
import json
import logging
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from django.conf import settings
from django.db.models import Avg, Min, Max, Count

from openai import OpenAI

from products.models import Product


logger = logging.getLogger(__name__)

MIN_COMPARABLE_LISTINGS = 5


def get_groq_client():

    if not settings.GROQ_API_KEY:
        raise ValueError("Groq API key is not configured.")

    return OpenAI(
        api_key=settings.GROQ_API_KEY,
        base_url="https://api.groq.com/openai/v1",
        timeout=20.0,
        max_retries=0,
    )

def parse_ai_json(content):

    if not content or not content.strip():
        raise ValueError("AI returned empty content.")

    content = content.strip()

    if content.startswith("```"):
        lines = content.splitlines()

        if lines[-1].strip() == "```":
            lines = lines[1:-1]

        content = "\n".join(lines).strip()

        if content.lower().startswith("json"):
            content = content[4:].strip()

    try:
        return json.loads(content)

    except json.JSONDecodeError as error:
        logger.exception("AI JSON parsing failed.")
        raise ValueError("AI returned invalid JSON.") from error



def analyze_product(title, price, category):

    client = get_groq_client()

    try:
        print("AI STEP 1: Analyzing product...", flush=True)

        instructions = """
        You are an e-commerce product analyst.

        Analyze the product using only the information provided.

        Identify:
        1. Key features explicitly supported by the product title.
        2. Potential target audience.
        3. Possible selling points based only on confirmed information.
        4. Product category relevance.

        Strict rules:
        - Do not invent product specifications.
        - Do not assume product condition.
        - Do not assume warranty information.
        - Do not assume accessories or included items.
        - Do not claim performance, quality, or durability without evidence.
        - A brand name or model name alone does not confirm every feature.
        - Target audience may be inferred, but must be treated as potential.
        - If information is insufficient, return an empty list where appropriate.
        - Do not treat the price as proof of product quality.

        Return valid JSON only, using exactly these keys:

        {
            "key_features": [],
            "target_audience": [],
            "selling_points": [],
            "category_relevance": ""
        }
        """

        product_details = f"""
        Product Title: {title}
        Product Price: {price}
        Product Category: {category}
        """

        response = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": instructions
                },
                {
                    "role": "user",
                    "content": product_details
                }
            ],
            temperature=0.3,
            max_tokens=700,
        )

        if not response.choices:
            raise ValueError("Groq returned no analysis.")

        content = response.choices[0].message.content

        analysis = parse_ai_json(content)

        required_keys = [
            "key_features",
            "target_audience",
            "selling_points",
            "category_relevance"
        ]

        if not isinstance(analysis, dict):
            raise ValueError("AI analysis must be a JSON object.")

        if not all(key in analysis for key in required_keys):
            raise ValueError("AI analysis response has missing fields.")

        for key in [
            "key_features",
            "target_audience",
            "selling_points"
        ]:
            if not isinstance(analysis[key], list):
                raise ValueError(
                    f"AI analysis field '{key}' must be a list."
                )

        if not isinstance(analysis["category_relevance"], str):
            raise ValueError(
                "AI category relevance must be a string."
            )

        print("AI STEP 1: Analysis completed!", flush=True)

        return analysis

    except Exception as error:
        logger.exception("AI STEP 1 failed.")
        print("AI STEP 1 ERROR:", repr(error), flush=True)
        raise

    finally:
        client.close()


def get_category_market_data(
    category_id,
    current_price,
    exclude_product_id=None
):
    """
    Compare the current asking price with active listings
    in the same category.

    A minimum of 5 comparable listings is required before
    assigning a market position.
    """

    print("DATABASE TOOL: Checking category market prices...", flush=True)

    try:
        current_price = Decimal(str(current_price))

    except (InvalidOperation, TypeError, ValueError) as error:
        raise ValueError("Invalid product price.") from error

    products = Product.objects.filter(
        category_id=category_id,
        is_sold=False
    )

    if exclude_product_id is not None:
        products = products.exclude(id=exclude_product_id)

    market_data = products.aggregate(
        average_price=Avg("price"),
        minimum_price=Min("price"),
        maximum_price=Max("price"),
        total_products=Count("id")
    )

    average_price = market_data["average_price"]
    minimum_price = market_data["minimum_price"]
    maximum_price = market_data["maximum_price"]
    total_products = market_data["total_products"]

    price_difference = None

    if (
        total_products < MIN_COMPARABLE_LISTINGS
        or average_price is None
        or average_price <= 0
    ):
        position = "unknown"

    else:
        average_price = Decimal(str(average_price))

        price_difference = (
            (current_price - average_price) / average_price
        ) * Decimal("100")

        if price_difference <= Decimal("-10"):
            position = "Budget-friendly"

        elif price_difference >= Decimal("10"):
            position = "Premium"

        else:
            position = "Average-priced"

    result = {
        "average_price": (
            str(average_price.quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            ))
            if average_price is not None else None
        ),

        "minimum_price": (
            str(minimum_price)
            if minimum_price is not None else None
        ),

        "maximum_price": (
            str(maximum_price)
            if maximum_price is not None else None
        ),

        "total_products": total_products,

        "minimum_required_listings": MIN_COMPARABLE_LISTINGS,

        "price_difference_percentage": (
            str(price_difference.quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            ))
            if price_difference is not None else None
        ),

        "market_position": position
    }

    print("DATABASE TOOL: Market analysis completed!", flush=True)
    print("MARKET DATA:", result, flush=True)

    return result

def generate_final_description(
    title,
    price,
    category,
    analysis,
    market_data
):
    client = get_groq_client()

    try:
        print("AI STEP 2: Generating description...", flush=True)

        instructions = """
You are a professional e-commerce product description writer
for an OLX-like marketplace.

Your task is to generate an attractive, clear, and honest
product description using the supplied product information.

STRICT RULES:

1. Do not invent product specifications.
2. Do not invent warranty information.
3. Do not invent product condition.
4. Do not invent accessories or included items.
5. Do not turn potential features into confirmed facts.
6. Do not claim quality, durability, or performance without evidence.
7. Use the target audience only to guide writing style.
8. Use only facts supported by the supplied product information.
9. Do not claim that market prices are externally verified.
10. Market position describes asking-price comparison only.
11. If market_position is "unknown", you MUST NOT mention
    budget-friendly, premium, competitive, affordable,
    cheap, expensive, or any market-price comparison.
    Do not infer market position from the average price.
12. If market position is Budget-friendly, you may say
    the asking price is below the observed category average.
13. If market position is Premium, you may say
    the asking price is above the observed category average.
14. Never describe a product as high quality merely because
    its asking price is higher.
15. If market position is Average-priced, avoid exaggerated
    price claims.
16. Use simple, natural and professional English.
17. Write between 40 and 60 words.
18. Return only the product description.
19. Do not include headings or explanations.

IMPORTANT INFORMATION:

- The product title, asking price, and category are supplied
  by the seller.
- Step 1 analysis is AI-generated. Use it only to understand
  the likely product context and target audience.
- Do not treat AI-generated analysis as proof of specifications
  or product condition.
- Do not include any fact that is not supported by the
  supplied product information.
- The database information is based only on active listings
  in the supplied product category.
- It is not a verified market-wide valuation.
- Market data must never be presented as an externally
  verified market price.

FINAL CHECK:

Before returning the description, verify that:
- No product specifications have been invented.
- No condition or warranty has been assumed.
- No unsupported claims have been included.
- The description contains between 40 and 60 words.

Return only the final product description.
"""

        product_context = f"""
PRODUCT INFORMATION:

Product Title: {title}
Seller Asking Price: ₹{price}
Product Category: {category}

STEP 1 - AI PRODUCT ANALYSIS:

{json.dumps(analysis, indent=2, ensure_ascii=False)}

DATABASE TOOL - CATEGORY MARKET INFORMATION:

{json.dumps(market_data, indent=2, ensure_ascii=False)}

Generate the final product description following all
the system instructions.
"""

        # STEP 2: Generate final description using Groq.
        response = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": instructions
                },
                {
                    "role": "user",
                    "content": product_context
                }
            ],
            temperature=0.4,
            max_completion_tokens=2048,
            reasoning_effort="low",
        )

        if not response.choices:
            raise ValueError("Groq returned no description.")

        choice = response.choices[0]
        description = choice.message.content

        if not description or not description.strip():
            raise ValueError(
                f"Groq returned empty content. "
                f"Finish reason: {choice.finish_reason}"
            )

        description = description.strip()

        print(
            "AI STEP 2: Description generated!",
            flush=True
        )

        return description

    except Exception as error:
        logger.exception("AI STEP 2 failed.")
        print("AI STEP 2 ERROR:", repr(error), flush=True)
        raise

    finally:
        client.close()




def generate_product_description(
    title,
    price,
    category,
    exclude_product_id=None
):
    try:
        print(
            "========== AI WORKFLOW STARTED ==========",
            flush=True
        )

        analysis = analyze_product(
            title=title,
            price=price,
            category=category.name
        )

        print(
            "AI STEP 1: Product analysis completed!",
            flush=True
        )

        market_data = get_category_market_data(
            category_id=category.id,
            current_price=price,
            exclude_product_id=exclude_product_id
        )

        print(
            "DATABASE TOOL: Market data fetched!",
            flush=True
        )

        description = generate_final_description(
            title=title,
            price=price,
            category=category.name,
            analysis=analysis,
            market_data=market_data
        )

        print(
            "========== AI WORKFLOW COMPLETED ==========",
            flush=True
        )

        return {
            "description": description,
            "analysis": analysis,
            "market_data": market_data
        }

    except Exception as error:
        logger.exception("Complete AI workflow failed.")
        print(
            "AI WORKFLOW ERROR:",
            repr(error),
            flush=True
        )
        raise
