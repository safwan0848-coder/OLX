import csv
import json
import time
import hashlib

from pathlib import Path
from decimal import Decimal
from datetime import datetime

from django.conf import settings
from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError

from products.models import Product

from ai import services
from ai import services_v1
from ai.performance import measure_workflow
from ai.evaluator import evaluate_description


TEST_CASES = [
    ("T01", "Samsung Phone", "10000", "Mobiles"),
    ("T02", "iPhone 15 Pro", "55000", "Mobiles"),
    ("T03", "Samsung Galaxy S23", "25000", "Mobiles"),
    ("T04", "iPhone 13 128GB Blue", "30000", "Mobiles"),
    ("T05", "Dell Laptop", "20000", "Electronics"),
    ("T06", "Sony WH-1000XM4 Headphones", "12000", "Electronics"),
    ("T07", "BMW 5 Series", "1000000", "Vehicles"),
    ("T08", "Python Programming Book", "500", "Books"),
    ("T09", "Wooden Dining Table", "8000", "Furniture"),
    ("T10", "Chair", "1500", "Furniture"),
]


def clear_analysis_cache(title, price, category):

    cache_input = json.dumps(
        [
            title,
            str(price),
            category.name,
            settings.GROQ_MODEL
        ],
        ensure_ascii=False
    )

    cache_key = "ai_analysis_v2:" + hashlib.sha256(
        cache_input.encode("utf-8")
    ).hexdigest()

    cache.delete(cache_key)


class Command(BaseCommand):

    help = "Evaluate V1 and V2 AI description workflows."

    def add_arguments(self, parser):

        parser.add_argument(
            "--limit",
            type=int,
            default=10
        )

        parser.add_argument(
            "--repeats",
            type=int,
            default=1
        )

        parser.add_argument(
            "--delay",
            type=float,
            default=2.0
        )

    def handle(self, *args, **options):

        limit = options["limit"]
        repeats = options["repeats"]
        delay = options["delay"]

        if not 1 <= limit <= len(TEST_CASES):
            raise CommandError("Invalid test case limit.")

        if repeats < 1 or delay < 0:
            raise CommandError("Invalid repeats or delay.")

        Category = Product._meta.get_field(
            "category"
        ).remote_field.model

        test_cases = TEST_CASES[:limit]

        categories = {
            category.name: category
            for category in Category.objects.all()
        }

        for _, _, _, category_name in test_cases:

            if category_name not in categories:
                raise CommandError(
                    f"Category not found: {category_name}"
                )

        results = []

        total_runs = len(test_cases) * repeats * 3

        run_number = 0

        timestamp = datetime.now().strftime(
            "%Y%m%d_%H%M%S"
        )

        output_dir = (
            Path(settings.BASE_DIR)
            / "evaluation_results"
        )

        output_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        json_path = output_dir / (
            f"evaluation_{timestamp}.json"
        )

        csv_path = output_dir / (
            f"evaluation_{timestamp}.csv"
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Starting {total_runs} workflow executions"
            )
        )

        for repetition in range(1, repeats + 1):

            for test_id, title, price, category_name in test_cases:

                price = Decimal(price)

                category = categories[category_name]

                versions = [
                    (
                        "V1",
                        services_v1.generate_product_description
                    ),
                    (
                        "V2_COLD",
                        services.generate_product_description
                    ),
                    (
                        "V2_WARM",
                        services.generate_product_description
                    ),
                ]

                for version, workflow in versions:

                    run_number += 1

                    if version == "V2_COLD":

                        clear_analysis_cache(
                            title,
                            price,
                            category
                        )

                    self.stdout.write(
                        f"\n[{run_number}/{total_runs}] "
                        f"{test_id} | {version} | "
                        f"Repeat {repetition} | {title}"
                    )

                    metrics = measure_workflow(
                        workflow=workflow,
                        title=title,
                        price=price,
                        category=category
                    )

                    evaluation = evaluate_description(
                        description=metrics["description"],
                        title=title,
                        category=category_name,
                        market_data=metrics["market_data"]
                    )

                    row = {
                        "test_id": test_id,
                        "repetition": repetition,
                        "version": version,
                        "title": title,
                        "price": str(price),
                        "category": category_name,
                        **metrics,
                        **evaluation,
                    }

                    results.append(row)

                    status = (
                        "SUCCESS"
                        if metrics["success"]
                        else "FAILED"
                    )

                    self.stdout.write(
                        f"Status: {status} | "
                        f"Time: {metrics['execution_time_seconds']}s | "
                        f"Calls: {metrics['api_calls']} | "
                        f"Tokens: {metrics['total_tokens']} | "
                        f"Words: {metrics['word_count']} | "
                        f"Fallback: {metrics['fallback_used']}"
                    )

                    if metrics["error"]:

                        self.stdout.write(
                            self.style.WARNING(
                                metrics["error"]
                            )
                        )

                    # Save after every execution.
                    # Completed results survive an interruption.

                    self.save_results(
                        results,
                        json_path,
                        csv_path
                    )

                    if run_number < total_runs:

                        time.sleep(delay)

        self.stdout.write(
            self.style.SUCCESS(
                "\nEvaluation completed!"
            )
        )

        self.stdout.write(
            f"JSON: {json_path}"
        )

        self.stdout.write(
            f"CSV: {csv_path}"
        )

    def save_results(
        self,
        results,
        json_path,
        csv_path
    ):

        with json_path.open(
            "w",
            encoding="utf-8"
        ) as file:

            json.dump(
                results,
                file,
                indent=4,
                ensure_ascii=False,
                default=str
            )

        csv_rows = []

        for result in results:

            row = {}

            for key, value in result.items():

                if key == "logs":
                    continue

                if isinstance(value, (list, dict)):

                    value = json.dumps(
                        value,
                        ensure_ascii=False,
                        default=str
                    )

                row[key] = value

            csv_rows.append(row)

        with csv_path.open(
            "w",
            newline="",
            encoding="utf-8-sig"
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=list(csv_rows[0].keys())
            )

            writer.writeheader()

            writer.writerows(csv_rows)