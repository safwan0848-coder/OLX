import re


RISKY_CLAIMS = [
    "warranty",
    "guarantee",
    "brand new",
    "like new",
    "mint condition",
    "unused",
    "original box",
    "genuine",
    "certified",
    "excellent condition",
    "good condition",
    "high quality",
    "superior performance",
    "high performance",
    "durable",
    "reliable",
    "long lasting",
]


PRICE_CLAIMS = [
    "budget",
    "budget-friendly",
    "premium",
    "competitive",
    "affordable",
    "cheap",
    "expensive",
    "bargain",
    "value for money",
    "notable price",
    "reasonable price",
    "attractive price",
    "great price",
    "best price",
    "excellent price",
]


def contains_phrase(text, phrase):

    pattern = (
        r"\b"
        + re.escape(phrase)
        + r"\b"
    )

    return bool(
        re.search(pattern, text, re.IGNORECASE)
    )


def evaluate_description(
    description,
    title,
    category,
    market_data
):

    if not description or not description.strip():

        return {
            "description_available": False,
            "word_count": 0,
            "word_count_compliant": False,
            "risky_claim_flags": [],
            "price_claim_flags": [],
            "risky_claim_check_passed": None,
            "price_neutrality_passed": None,
            "automatic_checks_passed": False,
        }

    text = description.lower()

    source = f"{title} {category}".lower()

    word_count = len(description.split())

    word_count_compliant = (
        40 <= word_count <= 60
    )

    risky_claim_flags = []

    for claim in RISKY_CLAIMS:

        if (
            contains_phrase(text, claim)
            and not contains_phrase(source, claim)
        ):

            risky_claim_flags.append(claim)

    market_position = (
        market_data or {}
    ).get("market_position", "unknown")

    price_claim_flags = []

    if market_position == "unknown":

        for claim in PRICE_CLAIMS:

            if (
                contains_phrase(text, claim)
                and not contains_phrase(source, claim)
            ):

                price_claim_flags.append(claim)

    risky_claim_check_passed = (
        len(risky_claim_flags) == 0
    )

    price_neutrality_passed = (
        len(price_claim_flags) == 0
        if market_position == "unknown"
        else None
    )

    automatic_checks_passed = (
        word_count_compliant
        and risky_claim_check_passed
        and price_neutrality_passed is not False
    )

    return {
        "description_available": True,
        "word_count": word_count,
        "word_count_compliant": word_count_compliant,
        "risky_claim_flags": risky_claim_flags,
        "price_claim_flags": price_claim_flags,
        "risky_claim_check_passed": risky_claim_check_passed,
        "price_neutrality_passed": price_neutrality_passed,
        "automatic_checks_passed": automatic_checks_passed,
    }