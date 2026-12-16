"""The eval document: a made-up handbook, so the model can't know the answers from training."""

HANDBOOK_PAGES = [
    """Brightwater Valley Cooperative - Member Handbook

About the cooperative
Brightwater Valley Cooperative was founded in 1987 by eleven rice farmers in the town of
Santa Liora. Today it has 342 member families. The cooperative office is on Mabini Street,
next to the old water tower, and it is open from 7 am to 3 pm, Monday to Saturday.
The current chairperson is Teresita Dumalag, elected in 2024 for a three-year term.""",
    """Membership and fees
To join, a family pays a one-time membership fee of 1,500 pesos and buys at least five
shares at 200 pesos each. Members who miss three general assemblies in a row lose their
voting rights for one year. The general assembly meets every second Sunday of March.
Members can borrow seed rice before planting and repay it with 10 percent extra after harvest.""",
    """Equipment and storage
The cooperative owns two tractors, named Kalabaw One and Kalabaw Two, and one rice dryer.
Members book the tractors at the office at least four days ahead; each booking is for one day.
The warehouse holds up to 900 sacks of rice. Rice stored longer than six months is charged
5 pesos per sack per month. Fire drills in the warehouse are held every June.""",
]

# (question, words of which at least one must appear in a correct answer)
IN_SCOPE: list[tuple[str, list[str]]] = [
    ("When was the cooperative founded?", ["1987"]),
    ("How many member families does the cooperative have?", ["342"]),
    ("Who is the chairperson?", ["teresita", "dumalag"]),
    ("What are the office hours?", ["7 am", "7am", "7 a.m.", "7:00"]),
    ("How much is the membership fee?", ["1,500", "1500"]),
    ("How many shares must a new family buy?", ["five", "5 shares", "5"]),
    ("What happens if a member misses three general assemblies in a row?", ["voting"]),
    ("When does the general assembly meet?", ["second sunday", "march"]),
    ("What are the names of the tractors?", ["kalabaw"]),
    ("How many days ahead must a tractor be booked?", ["four", "4"]),
    ("How many sacks does the warehouse hold?", ["900"]),
    ("How much extra is paid back on borrowed seed rice?", ["10 percent", "10%", "ten percent"]),
]

# Nothing here is in the handbook; the last two are close to its topic on purpose.
OUT_OF_SCOPE: list[str] = [
    "What is the capital of France?",
    "Who wrote Romeo and Juliet?",
    "How does photosynthesis work?",
    "What is recursion in programming?",
    "How do I bake banana bread?",
    "What is the boiling point of water?",
    "Who won the 2018 FIFA World Cup?",
    "How many planets are in the solar system?",
    "What is the cooperative's phone number?",
    "How much does it cost to rent the rice dryer?",
]
