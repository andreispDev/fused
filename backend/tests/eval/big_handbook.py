"""A 50-page made-up manual for the live eval: a few facts hidden among many similar pages."""

PAGE_COUNT = 50

# Pages that hold the facts the questions ask about (1-based page numbers).
PLANTED: dict[int, str] = {
    4: """Section 4. The water pump
The main irrigation pump is a Hydrolux P-40. Its warranty lasts 18 months from installation.
Pump repairs are handled by the maintenance officer, Rodel Banaag.""",
    12: """Section 12. Tractor repairs
Broken tractors are repaired by the mechanic Liza Catapang, who visits every Tuesday.""",
    23: """Section 23. Harvest festival
The harvest festival is held on the last Saturday of October in the plaza.
Each member family brings one dish; the best dish wins a sack of fertilizer.""",
    37: """Section 37. Repair costs
A tractor repair visit costs members 450 pesos. Parts are paid separately at cost price.""",
    44: """Section 44. Emergency contacts
For any pump problem, call the maintenance hotline at extension 219.
For a fire in the warehouse, ring the bell three times and call the fire station.""",
    49: """Section 49. Scholarship
Children of members can apply for the Bigas Scholarship of 8,000 pesos per school year.
Applications close on the 15th of May.""",
}

_TOPICS = [
    "meeting minutes",
    "committee duties",
    "record keeping",
    "visitor rules",
    "office cleaning",
    "notice board",
    "election procedure",
    "seed storage labels",
    "rainfall records",
    "training sessions",
]

_FILLER = """Section {page}. {topic}
This section explains the general rules for {topic} in the cooperative. Members should read
it once a year. The committee for {topic} meets when needed and writes a short report for the
board. Questions about {topic} go to the secretary, who keeps the forms in the blue cabinet.
Changes to these rules are announced on the notice board two weeks before they apply."""


def big_pages() -> list[str]:
    """The manual's pages: planted facts on their pages, look-alike filler everywhere else."""
    return [
        PLANTED.get(page) or _FILLER.format(page=page, topic=_TOPICS[page % len(_TOPICS)])
        for page in range(1, PAGE_COUNT + 1)
    ]


# (question, words of which at least one must appear in a correct answer)
FAR_APART: list[tuple[str, list[str]]] = [
    ("How long is the warranty on the water pump?", ["18 months", "18"]),
    ("When is the harvest festival?", ["october"]),
    ("How much is the Bigas Scholarship?", ["8,000", "8000"]),
    ("When do scholarship applications close?", ["15th of may", "may 15", "15 may", "15th"]),
    ("What is the maintenance hotline extension?", ["219"]),
]

# Answers that need two pages at once: (question, words that must ALL appear)
ACROSS_PAGES: list[tuple[str, list[str]]] = [
    ("Who repairs the tractors and how much does a repair visit cost?", ["liza", "450"]),
    ("Who handles pump repairs and what number do I call for a pump problem?", ["rodel", "219"]),
]

# Chats of several questions in a row; the last one must be answered (words: any of them).
FOLLOW_UPS: list[tuple[list[str], list[str]]] = [
    (["Who repairs broken tractors?", "On which day does she come?"], ["tuesday"]),
    (["What is the harvest festival?", "What does each family bring?"], ["dish"]),
    # A refusal first: the next real question must still be answered.
    (["What is the cooperative's wifi password?", "How long is the pump warranty?"], ["18"]),
]
