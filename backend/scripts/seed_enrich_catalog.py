#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Enrich catalog with ~2,000 realistic library items across diverse genres and formats.

Idempotent: checks current count first, skips if already enriched (>= 500 items).
Uses raw SQL via async SQLAlchemy for bulk insert performance.
"""
import asyncio
import os
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+asyncpg://l30:password@localhost:5435/l30_library",
)

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

utc = timezone.utc

# ---------------------------------------------------------------------------
# Branches & helpers
# ---------------------------------------------------------------------------
BRANCHES = ["Main Branch", "Elmdale Branch", "Jamie Chick Community Annex", "Bookmobile"]

PUBLISHERS = [
    "Penguin Random House", "HarperCollins", "Simon & Schuster", "Hachette Book Group",
    "Macmillan Publishers", "Scholastic", "Knopf", "Doubleday", "Scribner",
    "Farrar, Straus and Giroux", "Little, Brown and Company", "Atria Books",
    "Viking", "Dutton", "Riverhead Books", "Tor Books", "Del Rey",
    "Ace Books", "DAW Books", "Avon Books", "Berkley", "Bantam",
    "Crown", "Ecco", "Grand Central Publishing", "Gallery Books",
    "St. Martin's Press", "William Morrow", "Putnam", "Algonquin Books",
]

DVD_STUDIOS = [
    "A24", "Universal Pictures", "Warner Bros.", "Paramount Pictures",
    "20th Century Studios", "Sony Pictures", "Lionsgate", "Focus Features",
    "Neon", "Searchlight Pictures", "Amazon Studios", "Netflix",
]


def weighted_year():
    """Generate publication year weighted toward 2015-2025."""
    r = random.random()
    if r < 0.05:
        return random.randint(1960, 1989)
    elif r < 0.15:
        return random.randint(1990, 2004)
    elif r < 0.30:
        return random.randint(2005, 2014)
    elif r < 0.65:
        return random.randint(2015, 2020)
    else:
        return random.randint(2021, 2025)


def random_created_at():
    """Random datetime in last 2 years."""
    days_ago = random.randint(0, 730)
    dt = datetime.now(utc) - timedelta(days=days_ago, hours=random.randint(0, 23), minutes=random.randint(0, 59))
    return dt


def make_isbn():
    """Generate realistic 13-digit ISBN starting with 978."""
    prefix = "978"
    group = str(random.choice([0, 1]))
    registrant = str(random.randint(10, 99))
    publication = str(random.randint(100000, 999999))
    base = prefix + group + registrant + publication  # 978 + 1 + 2 + 6 = 12 digits
    # Calculate check digit
    total = 0
    for i, ch in enumerate(base[:12]):
        total += int(ch) * (1 if i % 2 == 0 else 3)
    check = (10 - (total % 10)) % 10
    return base[:12] + str(check)


def assign_status(idx):
    """60% available, 15% checked_out, 10% on_hold, 5% in_transit, 5% on_order, 5% reference."""
    mod = idx % 20
    if mod < 12:
        return "available"
    if mod < 15:
        return "checked_out"
    if mod < 17:
        return "on_hold"
    if mod == 17:
        return "in_transit"
    if mod == 18:
        return "on_order"
    return "reference"


# ---------------------------------------------------------------------------
# BOOK DATA GENERATORS
# ---------------------------------------------------------------------------

LITERARY_FICTION = [
    ("The Midnight Library", "Matt Haig", "A woman discovers a library between life and death, where each book lets her live a different version of her life."),
    ("Klara and the Sun", "Kazuo Ishiguro", "An Artificial Friend observes the world from a store window, hoping to be chosen by a customer, while pondering the nature of love."),
    ("The Vanishing Half", "Brit Bennett", "Twin sisters choose to live in two very different worlds, one black and one white, and the consequences ripple through generations."),
    ("Hamnet", "Maggie O'Farrell", "A reimagining of the story behind Shakespeare's son, exploring plague, grief, and the transformative power of art."),
    ("Beautiful World, Where Are You", "Sally Rooney", "Four young people navigate love, friendship, and the weight of the world in contemporary Ireland."),
    ("The Great Alone", "Kristin Hannah", "A family moves to Alaska in the 1970s seeking a fresh start, only to find that the wilderness tests everything they know."),
    ("Normal People", "Sally Rooney", "Two Irish teenagers from different social backgrounds forge a connection that changes their lives over several years."),
    ("The Goldfinch", "Donna Tartt", "A boy survives a bombing at a museum and escapes with a small painting that draws him into the underworld of art."),
    ("A Little Life", "Hanya Yanagihara", "Four college classmates move to New York, and over decades their friendships deepen as past traumas come to light."),
    ("Transcendent Kingdom", "Yaa Gyasi", "A Ghanaian American neuroscience PhD student grapples with her brother's death and her mother's depression."),
    ("The Nickel Boys", "Colson Whitehead", "Two boys at a reform school in Jim Crow-era Florida struggle to survive the brutality of the institution."),
    ("Homegoing", "Yaa Gyasi", "Two half-sisters born in eighteenth-century Ghana begin parallel family lines that stretch across three hundred years."),
    ("On Earth We're Briefly Gorgeous", "Ocean Vuong", "A letter from a Vietnamese American son to his illiterate mother, recounting their family's history of violence and tenderness."),
    ("Circe", "Madeline Miller", "The story of the witch Circe from Greek mythology, who transforms from an awkward nymph into a formidable goddess."),
    ("The Overstory", "Richard Powers", "Nine Americans whose lives are intertwined with trees come together to protect the last of the old-growth forests."),
    ("The Underground Railroad", "Colson Whitehead", "An enslaved girl escapes from a Georgia plantation via a literal underground railroad beneath the soil of the American South."),
    ("Lincoln in the Bardo", "George Saunders", "President Lincoln visits the crypt of his recently deceased son Willie, while the ghosts of the cemetery tell their stories."),
    ("Pachinko", "Min Jin Lee", "Four generations of a Korean family in Japan navigate discrimination, identity, and survival across the twentieth century."),
    ("Shuggie Bain", "Douglas Stuart", "A boy growing up in Glasgow in the 1980s tries to be the perfect son to his spirited but alcoholic mother."),
    ("My Brilliant Friend", "Elena Ferrante", "Two girls growing up in a poor neighborhood in Naples forge a friendship that will last a lifetime."),
    ("The Sympathizer", "Viet Thanh Nguyen", "A half-French, half-Vietnamese communist spy settles in Los Angeles after the fall of Saigon."),
    ("A Gentleman in Moscow", "Amor Towles", "A Russian count is sentenced to house arrest in a luxury hotel, where he lives for over thirty years."),
    ("Less", "Andrew Sean Greer", "A struggling novelist goes on a round-the-world trip to avoid his ex-boyfriend's wedding."),
    ("Piranesi", "Susanna Clarke", "A man lives in a mysterious house with infinite halls and an ocean flowing through its basement, recording his observations."),
    ("The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", "A reclusive Hollywood star recounts her glamorous and scandalous life through the stories of her seven marriages."),
    ("The Remains of the Day", "Kazuo Ishiguro", "An English butler reflects on his years of service and the choices that shaped his life as he takes a road trip."),
    ("Atonement", "Ian McEwan", "A young girl's accusation against her sister's lover reverberates through their lives during wartime England."),
    ("The Kite Runner", "Khaled Hosseini", "A man returns to Afghanistan to rescue the son of his childhood friend, confronting guilt and redemption."),
    ("The Brief Wondrous Life of Oscar Wao", "Junot Diaz", "A nerdy Dominican boy growing up in New Jersey struggles with love, identity, and a family curse."),
    ("Americanah", "Chimamanda Ngozi Adichie", "A young Nigerian woman navigates race and identity while living in America, and finds her way back to Lagos."),
    ("White Teeth", "Zadie Smith", "Two unlikely friends in multicultural London navigate family, history, and the complications of immigration."),
    ("The Corrections", "Jonathan Franzen", "An aging Midwestern couple and their three adult children struggle to hold their family together during the holidays."),
    ("Beloved", "Toni Morrison", "A formerly enslaved woman is haunted by the ghost of her dead daughter in post-Civil War Ohio."),
    ("The Secret History", "Donna Tartt", "A group of misfits at an elite Vermont college become entangled in a web of deception and murder."),
    ("A Visit from the Goon Squad", "Jennifer Egan", "Interconnected stories follow a music executive and his assistant across decades, exploring time, aging, and reinvention."),
    ("Olive Kitteridge", "Elizabeth Strout", "A retired schoolteacher in coastal Maine navigates the complexities of love, loss, and small-town life."),
    ("The Amazing Adventures of Kavalier & Clay", "Michael Chabon", "Two Jewish cousins create a comic book empire in 1940s New York, battling personal demons and the war."),
    ("Gilead", "Marilynne Robinson", "An aging minister writes a letter to his young son, reflecting on his life, faith, and family in small-town Iowa."),
    ("The Hours", "Michael Cunningham", "Three women across different eras are connected by Virginia Woolf's novel Mrs Dalloway."),
    ("The Road", "Cormac McCarthy", "A father and his young son walk through a post-apocalyptic landscape, struggling to survive while keeping their humanity."),
    ("Never Let Me Go", "Kazuo Ishiguro", "Students at an idyllic English boarding school discover a disturbing truth about their existence and their future."),
    ("Cloud Atlas", "David Mitchell", "Six nested stories spanning from the nineteenth century to a post-apocalyptic future explore how actions ripple across time."),
    ("Everything Is Illuminated", "Jonathan Safran Foer", "A young American travels to Ukraine to find the woman who saved his grandfather from the Nazis."),
    ("The Poisonwood Bible", "Barbara Kingsolver", "An evangelical Baptist minister takes his family to the Belgian Congo in 1959 with devastating consequences."),
    ("The Book Thief", "Markus Zusak", "Death narrates the story of a girl living in Nazi Germany who steals books and shares them with neighbors."),
    ("Life of Pi", "Yann Martel", "A sixteen-year-old Indian boy survives 227 days stranded on a lifeboat in the Pacific Ocean with a Bengal tiger."),
    ("The God of Small Things", "Arundhati Roy", "Fraternal twins in Kerala, India, navigate forbidden love, caste, and political upheaval in their small town."),
    ("Middlesex", "Jeffrey Eugenides", "A hermaphrodite narrator traces his family's journey from a tiny Greek village to Detroit across three generations."),
    ("The Wind-Up Bird Chronicle", "Haruki Murakami", "A man searches for his missing cat and wife, descending into a surreal underworld beneath Tokyo."),
    ("The Namesake", "Jhumpa Lahiri", "An Indian American man named after a Russian author navigates the gap between his parents' world and his own."),
    ("Interpreter of Maladies", "Jhumpa Lahiri", "Nine stories explore the lives of Indians and Indian Americans caught between old traditions and a new world."),
    ("The Year of Magical Thinking", "Joan Didion", "A memoir about the year following the sudden death of the author's husband while their daughter lay gravely ill."),
    ("When Breath Becomes Air", "Paul Kalanithi", "A neurosurgeon facing terminal lung cancer examines what makes life worth living."),
    ("The Light We Carry", "Michelle Obama", "Practical wisdom and reflections on navigating change and uncertainty with grace and purpose."),
    ("Demon Copperhead", "Barbara Kingsolver", "A boy born to a teenage single mother in southern Appalachia navigates foster care and the opioid crisis."),
    ("The Covenant of Water", "Abraham Verghese", "Three generations of a family in Kerala, India, grapple with a mysterious affliction that claims one life per generation."),
    ("North Woods", "Daniel Mason", "A single house in the woods of New England witnesses centuries of inhabitants, each leaving their mark."),
    ("The Berry Pickers", "Amanda Peters", "A Mi'kmaw family and a farming family's lives intertwine when a child goes missing in rural Nova Scotia."),
    ("Tom Lake", "Ann Patchett", "A mother recounts her youthful romance with a famous actor while picking cherries with her three grown daughters."),
    ("The Heaven & Earth Grocery Store", "James McBride", "A skeleton is found in a well in a small Pennsylvania town, unearthing the history of its diverse neighborhood."),
    ("Birnam Wood", "Eleanor Catton", "An activist gardening collective in New Zealand becomes entangled with a mysterious American billionaire."),
    ("Hello Beautiful", "Ann Napolitano", "Four sisters in a Chicago family navigate love, betrayal, and forgiveness across three decades."),
    ("The Bee Sting", "Paul Murray", "An Irish family in economic decline spirals toward catastrophe, each member harboring secrets."),
    ("All the Sinners Bleed", "S.A. Cosby", "A Black sheriff in a small Virginia town investigates a series of murders connected to dark community secrets."),
    ("Holly", "Stephen King", "Holly Gibney investigates a pair of diabolically evil killers while navigating the aftermath of the pandemic."),
    ("The Fraud", "Zadie Smith", "A housekeeper in Victorian England observes the trial of a notorious impostor and questions her own identity."),
    ("Yellowface", "R.F. Kuang", "After a fellow author's death, a struggling writer steals her unpublished manuscript and passes it off as her own."),
    ("Our Missing Hearts", "Celeste Ng", "In a near-future America, a twelve-year-old boy searches for his mother who disappeared after her poetry inspired protests."),
    ("Lessons", "Ian McEwan", "A man reflects on pivotal moments across his life, from an illicit teenage affair to fatherhood in middle age."),
    ("Trust", "Hernan Diaz", "Four competing narratives about a wealthy New York couple in the 1920s expose the myths we create about money and power."),
    ("Sea of Tranquility", "Emily St. John Mandel", "A time traveler investigates an anomaly that connects a 1912 airship journey to a lunar colony in the future."),
    ("The School for Good Mothers", "Jessie Xun Mei Chan", "A woman is sent to a government institution for mothers deemed inadequate, forced to prove she deserves her daughter."),
    ("Intimacies", "Katie Kitamura", "An interpreter at the International Criminal Court in The Hague navigates moral ambiguity in her professional and personal life."),
    ("Bewilderment", "Richard Powers", "An astrobiologist and his neurodivergent son explore the cosmos and neuroscience while grieving their wife and mother."),
    ("Detransition, Baby", "Torrey Peters", "Three women navigate parenthood, identity, and what it means to build a family outside conventional norms."),
    ("The Prophets", "Robert Jones Jr.", "Two enslaved men on a Mississippi plantation share a forbidden love that threatens the plantation's fragile order."),
    ("Interior Chinatown", "Charles Yu", "An Asian American extra in a police procedural navigates the stereotypical roles Hollywood offers him."),
    ("Memorial", "Bryan Washington", "Two men in Houston navigate their failing relationship while each cares for the other's ailing parent."),
    ("Writers & Lovers", "Lily King", "A grieving young woman in her thirties juggles working as a waitress while trying to finish her first novel."),
    ("Such a Fun Age", "Kiley Reid", "A young Black babysitter and her white employer navigate race, privilege, and performative allyship."),
    ("The City We Became", "N.K. Jemisin", "New York City is born as a living entity, and its boroughs must unite against an ancient evil threatening to destroy them."),
    ("Mexican Gothic", "Silvia Moreno-Garcia", "A socialite investigates her cousin's mysterious illness at a crumbling English-style mansion in 1950s Mexico."),
    ("The Midnight Library", "Matt Haig", "Between life and death lies a library where every book offers a chance to try another version of life."),
    ("Piranesi", "Susanna Clarke", "A man living in a house of infinite halls and an ocean tides through the lower floors seeks the truth of his existence."),
    ("The Sentence", "Louise Erdrich", "A haunted bookstore in Minneapolis becomes the setting for a meditation on ghosts, justice, and the power of stories."),
    ("How Beautiful We Were", "Imbolo Mbue", "A small African village fights against an American oil company that is poisoning their land and water."),
    ("Harlem Shuffle", "Colson Whitehead", "A furniture store owner in 1960s Harlem gets drawn into a heist that threatens his respectable life."),
    ("Matrix", "Lauren Groff", "A young outcast is sent to a struggling English abbey in the twelfth century and transforms it into a thriving community."),
    ("Crossroads", "Jonathan Franzen", "A Midwestern family in the early 1970s wrestles with faith, desire, and the generation gap."),
    ("Great Circle", "Maggie Shipstead", "A female aviator's daring life parallels a modern actress cast to play her in a biopic."),
    ("No One Is Talking About This", "Patricia Lockwood", "A woman who lives her life online is pulled back to reality when her family faces a devastating crisis."),
    ("Under the Whispering Door", "TJ Klune", "A recently deceased man discovers a magical tea shop that serves as a waystation between life and death."),
    ("Project Hail Mary", "Andy Weir", "An astronaut wakes up alone on a spaceship with no memory and must save Earth from an extinction-level threat."),
    ("Cloud Cuckoo Land", "Anthony Doerr", "Five characters across centuries are connected by an ancient text about a man who longs to be transformed into a bird."),
    ("The Love Songs of W.E.B. Du Bois", "Honoree Fanonne Jeffers", "A young woman uncovers her family's entwined history with the Creek people and the founding of a Georgia town."),
    ("The Personal Librarian", "Marie Benedict", "The first female librarian at the Morgan Library navigates a secret identity in Gilded Age New York."),
    ("Malibu Rising", "Taylor Jenkins Reid", "Four famous siblings throw an epic end-of-summer party in 1983 Malibu that changes their lives forever."),
    ("The Invisible Life of Addie LaRue", "V.E. Schwab", "A woman makes a deal with the devil in 1714 France and is cursed to be forgotten by everyone she meets."),
    ("The Midnight Library", "Matt Haig", "A woman finds a magical library between life and death where she can sample alternate lives she could have lived."),
]

MYSTERY_THRILLER = [
    ("The Maid", "Nita Prose", "A hotel maid with a unique way of seeing the world discovers a dead body and becomes the prime suspect."),
    ("The It Girl", "Ruth Ware", "A woman revisits a decade-old murder conviction when new evidence suggests the wrong person may be in prison."),
    ("The Paris Apartment", "Lucy Foley", "A woman arrives at her half-brother's apartment in Paris to find him missing and the neighbors hiding secrets."),
    ("Run Rose Run", "Dolly Parton and James Patterson", "A young singer arrives in Nashville with a dark secret that threatens her rising career."),
    ("The Match", "Harlan Coben", "A man's DNA test reveals unexpected family connections that lead him into a dangerous world of deception."),
    ("The Maid's Diary", "Loreth Anne White", "A missing housekeeper's diary entries reveal the dark underbelly of a wealthy neighborhood."),
    ("The Last Thing He Told Me", "Laura Dave", "After her husband disappears, a woman must figure out the truth about his past to protect her stepdaughter."),
    ("The Silent Patient", "Alex Michaelides", "A psychotherapist becomes obsessed with a famous painter who shot her husband and then stopped speaking entirely."),
    ("The Woman in the Window", "A.J. Finn", "An agoraphobic woman believes she witnessed a crime in the apartment building across the street."),
    ("Gone Girl", "Gillian Flynn", "On the morning of their fifth wedding anniversary, a wife goes missing and her husband becomes the prime suspect."),
    ("The Girl on the Train", "Paula Hawkins", "A woman who commutes by train every day becomes entangled in a missing persons investigation."),
    ("Big Little Lies", "Liane Moriarty", "Three mothers at a school trivia night become involved in a murder investigation that exposes community secrets."),
    ("Dark Places", "Gillian Flynn", "A woman whose family was murdered when she was seven investigates whether her brother truly committed the crime."),
    ("In the Woods", "Tana French", "A Dublin detective investigates a murder that echoes the traumatic disappearance of his childhood friends."),
    ("The Turn of the Key", "Ruth Ware", "A nanny in a remote Scottish house discovers the smart home technology may be watching her as closely as she watches the children."),
    ("One of Us Is Lying", "Karen M. McManus", "Five students walk into detention, but only four walk out alive, and everyone is a suspect."),
    ("The Couple Next Door", "Shari Lapena", "A couple returns from a dinner party to find their baby missing from the crib."),
    ("Behind Closed Doors", "B.A. Paris", "A seemingly perfect marriage hides a terrifying secret that no one could imagine."),
    ("The Woman in Cabin 10", "Ruth Ware", "A journalist on a luxury cruise witnesses a woman being thrown overboard, but no one believes her."),
    ("An Anonymous Girl", "Greer Hendricks and Sarah Pekkanen", "A woman who signs up for a psychology study begins to fear the professor running the experiment."),
    ("The Chain", "Adrian McKinty", "A mother must kidnap another child to save her own daughter from a diabolical chain of abductions."),
    ("Verity", "Colleen Hoover", "A struggling writer discovers a horrifying manuscript in a bestselling author's home that blurs the line between fiction and reality."),
    ("The Guest List", "Lucy Foley", "A wedding on a remote Irish island turns deadly when a body is discovered during the celebrations."),
    ("The Sanatorium", "Sarah Pearse", "A detective investigates disappearances at a converted sanatorium hotel high in the Swiss Alps."),
    ("The Hunting Party", "Lucy Foley", "A group of old friends gathers at a remote Scottish lodge for New Year's, where tensions and secrets boil over."),
    ("Rock Paper Scissors", "Alice Feeney", "A couple on a trip to Scotland to fix their marriage discovers that neither is who they seem to be."),
    ("Then She Was Gone", "Lisa Jewell", "A woman's perfect life falls apart when she investigates the years-old disappearance of her teenage daughter."),
    ("The Other Black Girl", "Zakiya Dalila Harris", "The only Black editorial assistant at a publishing house is thrilled when a second Black woman is hired, until things turn sinister."),
    ("Razorblade Tears", "S.A. Cosby", "Two ex-convicts team up to find the people who murdered their sons, uncovering a criminal conspiracy."),
    ("The Maidens", "Alex Michaelides", "A group therapist suspects a charismatic Greek tragedy professor at Cambridge of being a murderer."),
    ("Mexican Gothic", "Silvia Moreno-Garcia", "A glamorous socialite investigates her cousin's terror at a remote English-Gothic mansion in rural Mexico."),
    ("The Investigator", "John Sandford", "A US Marshal hunts a kidnapper across the wilds of Minnesota in a race against time."),
    ("Dark Matter", "Blake Crouch", "A physics professor is abducted and wakes up in an alternate version of his life, desperate to return to his family."),
    ("Recursion", "Blake Crouch", "A neuroscientist's invention that allows people to relive memories threatens to unravel reality itself."),
    ("The Whisper Man", "Alex North", "A father and son move to a town with a dark history of child disappearances and a killer known as The Whisper Man."),
    ("In a Dark, Dark Wood", "Ruth Ware", "A bachelorette party in a remote glass house in the woods turns deadly when old secrets resurface."),
    ("The 7 1/2 Deaths of Evelyn Hardcastle", "Stuart Turton", "A man relives the same day eight times in eight different bodies, trying to solve a murder."),
    ("The Housemaid", "Freida McFadden", "A woman takes a housemaid position for a wealthy family and discovers their home hides dangerous secrets."),
    ("The Only Good Indians", "Stephen Graham Jones", "Four Native American men are hunted by an entity connected to a traumatic hunting trip from their youth."),
    ("Mexican Gothic", "Silvia Moreno-Garcia", "A bold socialite investigates dark secrets at a crumbling estate in 1950s Mexico."),
    ("Ninth House", "Leigh Bardugo", "A young woman with a dark past monitors Yale's secret societies and their occult activities."),
    ("The Chalk Man", "C.J. Tudor", "A man's childhood memories of a series of chalk figure drawings are connected to a decades-old murder."),
    ("The Kind Worth Killing", "Peter Swanson", "Two strangers on a flight from London hatch a plan to murder one of their spouses."),
    ("Eight Perfect Murders", "Peter Swanson", "A bookseller who once wrote a blog post about perfect fictional murders finds himself connected to real killings."),
    ("The Push", "Ashley Audrain", "A new mother struggles with the fear that there is something terribly wrong with her daughter."),
    ("The Night Swim", "Megan Goldin", "A true-crime podcaster covering a rape trial receives anonymous letters about another unsolved case in the same town."),
    ("Survive the Night", "Riley Sager", "A college student accepts a ride home with a stranger for Thanksgiving, then suspects he may be a serial killer."),
    ("Final Girls", "Riley Sager", "One of three women who survived separate mass murders must confront the past when a second survivor is found dead."),
    ("The Last House on Needless Street", "Catriona Ward", "Three neighbors in a dead-end street each harbor dark secrets in this boundary-pushing psychological thriller."),
    ("The Searcher", "Tana French", "A retired detective moves to a remote Irish village and is drawn into investigating a teenager's disappearance."),
]

SCIFI_FANTASY = [
    ("The Poppy War", "R.F. Kuang", "A war orphan discovers she has shamanic powers and must decide how far she will go to save her country."),
    ("Babel", "R.F. Kuang", "A Chinese orphan at Oxford's Royal Institute of Translation discovers that silver-working and translation are tools of empire."),
    ("The Fifth Season", "N.K. Jemisin", "On a planet wracked by catastrophic seismic events, a woman searches for her kidnapped daughter."),
    ("Legends & Lattes", "Travis Baldree", "A barbarian warrior retires from adventuring to open a coffee shop in a city that has never heard of coffee."),
    ("A Memory Called Empire", "Arkady Martine", "An ambassador to a galactic empire must solve her predecessor's murder while navigating political intrigue."),
    ("The Calculating Stars", "Mary Robinette Kowal", "In an alternate 1950s, a mathematician fights to become an astronaut after a meteorite threatens all life on Earth."),
    ("Piranesi", "Susanna Clarke", "A man living in a vast, otherworldly house with an ocean in its basement records his solitary existence."),
    ("The Goblin Emperor", "Katherine Addison", "A half-goblin prince unexpectedly inherits the throne and must navigate a court full of political intrigue."),
    ("All Systems Red", "Martha Wells", "A security android who has hacked its own governing module would rather watch soap operas than deal with humans."),
    ("The Long Way to a Small, Angry Planet", "Becky Chambers", "A diverse crew aboard a tunneling ship navigates the galaxy and each other's differences."),
    ("Gideon the Ninth", "Tamsyn Muir", "A swordswoman and her nemesis necromancer must work together to compete for immortality in a haunted palace."),
    ("The House in the Cerulean Sea", "TJ Klune", "A caseworker visits a magical orphanage on a remote island and finds love, family, and purpose."),
    ("Children of Time", "Adrian Tchaikovsky", "The last survivors of humanity discover a terraformed planet inhabited by evolved spiders with their own civilization."),
    ("Station Eleven", "Emily St. John Mandel", "After a devastating pandemic, a traveling Shakespearean theater company searches for beauty in a collapsed world."),
    ("Annihilation", "Jeff VanderMeer", "Four women enter a mysterious quarantined zone called Area X, where the laws of nature do not apply."),
    ("The Three-Body Problem", "Cixin Liu", "A secret military project sends signals into space, and an alien civilization prepares to invade Earth."),
    ("Red Mars", "Kim Stanley Robinson", "The first colonists on Mars struggle to terraform the planet while political tensions threaten their mission."),
    ("Ancillary Justice", "Ann Leckie", "A ship's artificial intelligence, now trapped in a single human body, seeks revenge against the ruler who destroyed her."),
    ("Kindred", "Octavia Butler", "A modern Black woman is repeatedly pulled back in time to the antebellum South, where she must ensure her own ancestor's survival."),
    ("The Left Hand of Darkness", "Ursula K. Le Guin", "An envoy to a planet of ambisexual humans must navigate political intrigue and a harrowing journey across the ice."),
    ("Dune", "Frank Herbert", "A noble family takes control of a desert planet that produces the most valuable substance in the universe."),
    ("Ender's Game", "Orson Scott Card", "A brilliant child is recruited into a military academy in space to prepare for an alien invasion."),
    ("Neuromancer", "William Gibson", "A washed-up hacker is recruited for the ultimate hack against a powerful artificial intelligence."),
    ("Snow Crash", "Neal Stephenson", "A pizza deliveryman and hacker discovers a plot involving a computer virus that also affects people in real life."),
    ("The Dispossessed", "Ursula K. Le Guin", "A physicist from an anarchist moon travels to the capitalist mother planet, challenging both societies' assumptions."),
    ("Hyperion", "Dan Simmons", "Seven pilgrims journey to a distant world to confront the Shrike, a mysterious being that may decide humanity's fate."),
    ("Foundation", "Isaac Asimov", "A mathematician predicts the fall of the galactic empire and establishes a foundation to shorten the coming dark age."),
    ("The Hitchhiker's Guide to the Galaxy", "Douglas Adams", "An ordinary man is rescued from Earth's demolition and embarks on a wildly improbable journey through space."),
    ("Brave New World", "Aldous Huxley", "In a future society of genetically modified citizens and constant pleasure, one man questions everything."),
    ("Fahrenheit 451", "Ray Bradbury", "A fireman whose job is to burn books begins to question a society that has outlawed reading."),
    ("The Handmaid's Tale", "Margaret Atwood", "In a totalitarian theocracy, a woman is forced to serve as a reproductive surrogate for the ruling class."),
    ("Slaughterhouse-Five", "Kurt Vonnegut", "A soldier becomes unstuck in time, experiencing the firebombing of Dresden and alien abduction."),
    ("Do Androids Dream of Electric Sheep?", "Philip K. Dick", "A bounty hunter tracks down rogue androids in a post-apocalyptic San Francisco, questioning what it means to be human."),
    ("The War of the Worlds", "H.G. Wells", "Martians invade Victorian England with devastating heat-ray weapons in this foundational science fiction novel."),
    ("Solaris", "Stanislaw Lem", "Scientists orbiting a sentient ocean planet confront manifestations of their deepest memories and regrets."),
    ("The Stars Are Legion", "Kameron Hurley", "Women aboard decaying biological worldships fight for control of the dwindling resources of the Legion."),
    ("Parable of the Sower", "Octavia Butler", "In a near-future America ravaged by climate change, a young woman with a dangerous gift founds a new community."),
    ("The City & the City", "China Mieville", "A detective investigates a murder that crosses the boundary between two cities that exist in the same physical space."),
    ("Piranesi", "Susanna Clarke", "In a house of infinite rooms and an ocean in its halls, a man records his solitary existence."),
    ("Exhalation", "Ted Chiang", "Nine stories explore free will, determinism, time travel, and the nature of the universe."),
    ("Black Sun", "Rebecca Roanhorse", "Inspired by pre-Columbian civilizations, a blind young man and a ship captain converge on a holy city during a solar eclipse."),
    ("The Jasmine Throne", "Tasha Suri", "A captive princess and a maidservant with forbidden magic forge an alliance to overthrow an empire."),
    ("The Sword of Kaigen", "M.L. Wang", "A warrior mother in a remote mountain village must wield ice powers she long abandoned to protect her family."),
    ("Piranesi", "Susanna Clarke", "A mysterious house with infinite halls harbors secrets that could rewrite a man's understanding of reality."),
    ("A Psalm for the Wild-Built", "Becky Chambers", "A tea monk and a wild robot meet in the wilderness and search for what people truly need."),
    ("Murderbot Diaries", "Martha Wells", "A self-aware security bot that has hacked its governing module must protect its human clients from corporate conspiracies."),
    ("Light from Uncommon Stars", "Ryka Aoki", "A violin teacher who sold her soul to the devil and an alien starship captain help a transgender runaway."),
    ("Translation State", "Ann Leckie", "Three characters on the edge of a vast interstellar empire navigate treaties, identity, and alien biology."),
    ("Witch King", "Martha Wells", "A demon prince awakes from imprisonment and must piece together what happened while unraveling political conspiracies."),
    ("Starter Villain", "John Scalzi", "A man inherits his uncle's supervillain business, complete with genetically enhanced dolphins and volcano lairs."),
]

ROMANCE = [
    ("Beach Read", "Emily Henry", "Two writers with opposite genres swap styles for the summer while falling for each other at neighboring beach houses."),
    ("The Flatshare", "Beth O'Leary", "Two strangers share a bed, one sleeping in it at night, the other during the day, leaving notes that become something more."),
    ("People We Meet on Vacation", "Emily Henry", "Two best friends who take annual trips together must confront their feelings after a falling out."),
    ("The Love Hypothesis", "Ali Hazelwood", "A PhD student fakes a relationship with a professor to convince her best friend she has moved on."),
    ("Book Lovers", "Emily Henry", "A literary agent and a grumpy editor keep running into each other in a small North Carolina town."),
    ("The Hating Game", "Sally Thorne", "Two executive assistants who share an office and despise each other compete for the same promotion."),
    ("Get a Life, Chloe Brown", "Talia Hibbert", "A chronically ill woman creates a bucket list and enlists her grumpy neighbor to help her complete it."),
    ("The Kiss Quotient", "Helen Hoang", "An autistic woman hires an escort to teach her about physical intimacy, and real feelings develop."),
    ("In a Holidaze", "Christina Lauren", "A woman makes a wish on a Christmas star and finds herself reliving the same holiday until she gets it right."),
    ("The Bride Test", "Helen Hoang", "A Vietnamese American man on the autism spectrum agrees to meet a woman his mother has chosen for him."),
    ("Red, White & Royal Blue", "Casey McQuiston", "The First Son of the United States falls for the Prince of Wales in a secret romance."),
    ("One Last Stop", "Casey McQuiston", "A cynical girl falls for a mysterious woman on the subway who turns out to be displaced in time."),
    ("Boyfriend Material", "Alexis Hall", "Two men who are completely wrong for each other fake a relationship that becomes unexpectedly real."),
    ("Act Your Age, Eve Brown", "Talia Hibbert", "A woman who cannot keep a job crashes into the life of an uptight B&B owner and turns everything upside down."),
    ("The Soulmate Equation", "Christina Lauren", "A single mom and statistician discovers that a DNA-based matchmaking company has found her a perfect match."),
    ("It Happened One Summer", "Tessa Bailey", "A socialite is sent to a small fishing town by her stepfather and clashes with the rugged local sea captain."),
    ("You Deserve Each Other", "Sarah Hogle", "An engaged couple who have fallen out of love compete to make the other call off the wedding."),
    ("Take a Hint, Dani Brown", "Talia Hibbert", "A career-focused professor and a rugby player fake a relationship that goes viral online."),
    ("Honey Girl", "Morgan Rogers", "A woman wakes up in Las Vegas married to a stranger and must decide whether to follow logic or her heart."),
    ("The Ex Talk", "Rachel Lynn Solomon", "Two public radio hosts who despise each other are forced to co-host a show about relationship advice."),
    ("The Heart Principle", "Helen Hoang", "A violinist on the autism spectrum navigates a casual relationship that becomes unexpectedly meaningful."),
    ("Written in the Stars", "Alexandria Bellefleur", "An astrologer and an actuary with nothing in common fake a relationship to appease their families."),
    ("A Court of Thorns and Roses", "Sarah J. Maas", "A mortal huntress is dragged to a magical land where she discovers her captor is not what he seems."),
    ("The Spanish Love Deception", "Elena Armas", "A woman enlists a colleague she cannot stand to pose as her date at her sister's wedding in Spain."),
    ("Things We Never Got Over", "Lucy Score", "A woman fleeing her wedding runs into a grumpy small-town barber who reluctantly helps her start over."),
    ("Happiness for Beginners", "Katherine Center", "A recently divorced woman signs up for a wilderness survival course and finds unexpected connection."),
    ("Funny Story", "Emily Henry", "Two people dumped by their exes who are now dating each other become unlikely roommates and co-conspirators."),
    ("Just for the Summer", "Abby Jimenez", "Two people cursed to always see their exes find love after them decide to date each other and break the cycle."),
    ("Love, Theoretically", "Ali Hazelwood", "A physics professor who moonlights as a fake girlfriend falls for a man who represents everything she opposes."),
    ("Fourth Wing", "Rebecca Yarros", "A young woman enters a brutal war college for dragon riders and must survive impossible odds."),
    ("Happy Place", "Emily Henry", "Two exes pretend they are still together for one last group vacation at their favorite lakehouse."),
    ("Icebreaker", "Hannah Grace", "A figure skater and a hockey captain are forced to share ice time, sparking a rivalry that turns to romance."),
    ("Part of Your World", "Abby Jimenez", "An emergency room doctor falls for a charming small-town carpenter from the wrong side of the tracks."),
    ("The Dead Romantics", "Ashley Poston", "A ghostwriter who does not believe in love is haunted by the ghost of her handsome new editor."),
    ("Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", "Two friends create video games together over decades, navigating love, loss, and creative partnership."),
    ("Check & Mate", "Ali Hazelwood", "A former chess prodigy re-enters the competitive world and falls for her biggest rival."),
    ("Twisted Love", "Ana Huang", "A woman falls for her brother's best friend, a cold and calculating man with a dark past."),
    ("The True Love Experiment", "Christina Lauren", "A romance author agrees to find love on a reality dating show run by a scientist studying attraction."),
    ("Better Than the Movies", "Lynn Painter", "A romantic teen enlists her annoying neighbor to help her win her childhood crush, but plans go awry."),
    ("Loathe at First Sight", "Suzanne Park", "Two video game designers compete for the same promotion while sparring over everything from marketing to office snacks."),
    ("When in Rome", "Sarah Adams", "A famous pop star escapes to a small town and falls for a grumpy pie shop owner."),
    ("The Do-Over", "Lynn Painter", "After a terrible Valentine's Day, a woman gets to relive the day and discovers love in an unexpected place."),
    ("Reminders of Him", "Colleen Hoover", "A woman released from prison tries to reconnect with her daughter and finds an unlikely ally."),
    ("Daisy Jones & The Six", "Taylor Jenkins Reid", "A rock band's meteoric rise and dramatic breakup in the 1970s, told through oral history interviews."),
    ("If He Had Been with Me", "Laura Nowlin", "Two childhood neighbors whose friendship evolves into something deeper during high school."),
    ("Love on the Brain", "Ali Hazelwood", "A neuroscientist must work with her sworn nemesis on a NASA project and discovers he is not what she expected."),
    ("Wrong Place Wrong Time", "Gillian McAllister", "A mother witnesses her son commit a crime and wakes up the day before, moving backward through time to prevent it."),
    ("A Holly Jolly Ever After", "Julie Murphy and Sierra Simone", "A former Disney Channel star and a pastor's daughter find unexpected love during a holiday movie production."),
    ("Twisted Lies", "Ana Huang", "A social media influencer and a mysterious hacker enter a fake relationship that becomes dangerously real."),
    ("The Fine Print", "Lauren Asher", "An heiress and the grandfather's chosen successor must work together to save a beloved amusement park."),
]

CHILDREN_MIDDLE_GRADE = [
    ("Wings of Fire: The Dragonet Prophecy", "Tui T. Sutherland", "Five young dragons raised in a cave must fulfill a prophecy to end a war that has raged for generations."),
    ("Diary of a Wimpy Kid: Big Shot", "Jeff Kinney", "Greg Heffley reluctantly joins the basketball team after his mother signs him up without asking."),
    ("Dog Man: Twenty Thousand Fleas Under the Sea", "Dav Pilkey", "Dog Man battles an army of fleas and a mysterious villain in this action-packed graphic novel."),
    ("The Bad Guys: One Last Thing", "Aaron Blabey", "The Bad Guys face their biggest challenge yet as they try to save the world one final time."),
    ("Minecraft: The Island", "Max Brooks", "A new player wakes up on a mysterious island and must learn to survive in a blocky wilderness."),
    ("The Last Cuentista", "Donna Barba Higuera", "A girl in a future spaceship fleeing a destroyed Earth uses her grandmother's stories to preserve culture."),
    ("Amari and the Night Brothers", "B.B. Alston", "A girl discovers a secret society of supernatural beings while searching for her missing brother."),
    ("The Wild Robot", "Peter Brown", "A robot shipwrecked on an island must learn from the animals to survive and finds an unexpected family."),
    ("Percy Jackson: The Chalice of the Gods", "Rick Riordan", "Percy must complete three quests for the gods to earn recommendation letters for college."),
    ("New Kid", "Jerry Craft", "A boy navigates being one of the few kids of color at his new prestigious private school."),
    ("Hatchet", "Gary Paulsen", "A thirteen-year-old survives alone in the Canadian wilderness after a plane crash with only a hatchet."),
    ("Holes", "Louis Sachar", "A boy is sent to a juvenile detention camp where the inmates dig holes in a dried-up lake bed."),
    ("Wonder", "R.J. Palacio", "A boy with facial differences navigates fifth grade at a new school while teaching others about kindness."),
    ("Charlotte's Web", "E.B. White", "A spider named Charlotte saves her pig friend Wilbur from slaughter by weaving messages in her web."),
    ("Bridge to Terabithia", "Katherine Paterson", "Two lonely children create a magical kingdom in the woods that becomes a refuge from their difficult lives."),
    ("The Giver", "Lois Lowry", "A boy in a seemingly perfect community discovers the dark truth behind his society's sameness."),
    ("Number the Stars", "Lois Lowry", "A Danish girl helps her Jewish best friend escape the Nazis during World War II."),
    ("Esperanza Rising", "Pam Munoz Ryan", "A wealthy Mexican girl must adjust to the hard life of a farmworker during the Great Depression."),
    ("The One and Only Ivan", "Katherine Applegate", "A captive gorilla at a mall dreams of a better life and befriends a baby elephant."),
    ("Tuck Everlasting", "Natalie Babbitt", "A girl discovers a family that has accidentally become immortal and must decide whether eternal life is a gift or a curse."),
    ("Matilda", "Roald Dahl", "A brilliant young girl with telekinetic powers stands up to her cruel parents and headmistress."),
    ("Charlie and the Chocolate Factory", "Roald Dahl", "A poor boy wins a tour of the most magnificent chocolate factory in the world."),
    ("The Phantom Tollbooth", "Norton Juster", "A bored boy drives through a magical tollbooth into a land where words and numbers are at war."),
    ("Where the Red Fern Grows", "Wilson Rawls", "A boy in the Ozarks saves up to buy two coonhounds and trains them to be champion hunters."),
    ("The Cricket in Times Square", "George Selden", "A cricket from Connecticut finds himself in a Times Square subway station and befriends a boy and his pets."),
    ("From the Mixed-Up Files of Mrs. Basil E. Frankweiler", "E.L. Konigsburg", "Two siblings run away to live in the Metropolitan Museum of Art and solve a mystery."),
    ("The Penderwicks", "Jeanne Birdsall", "Four sisters spending summer in the Berkshires befriend a boy and have adventures in the cottage gardens."),
    ("Ivy + Bean", "Annie Barrows", "Two very different girls become unlikely best friends and embark on imaginative adventures."),
    ("Stargirl", "Jerry Spinelli", "A free-spirited new student transforms her conformist high school and the boy who falls for her."),
    ("Frindle", "Andrew Clements", "A boy invents a new word for pen and ignites a battle with his language-loving teacher."),
    ("Ramona Quimby, Age 8", "Beverly Cleary", "Ramona navigates the challenges of third grade, from annoying classmates to a new baby sister."),
    ("The Miraculous Journey of Edward Tulane", "Kate DiCamillo", "A china rabbit is loved, lost, and found again on a journey that teaches him about the power of love."),
    ("Because of Winn-Dixie", "Kate DiCamillo", "A lonely girl finds a dog at the grocery store and together they make friends in their new town."),
    ("Merci Suarez Changes Gears", "Meg Medina", "A Cuban American girl navigates school, family, and her grandfather's declining health in this Newbery winner."),
    ("Front Desk", "Kelly Yang", "A Chinese American girl works the front desk of a motel while her parents struggle to build a life in America."),
    ("Genesis Begins Again", "Alicia D. Williams", "A thirteen-year-old with a list of things she hates about herself learns to love who she is."),
    ("The Parker Inheritance", "Varian Johnson", "Two friends uncover a family mystery connected to their town's racist past and a hidden treasure."),
    ("Aru Shah and the End of Time", "Roshani Chokshi", "A girl accidentally frees a demon and must journey through Hindu mythology to save the world."),
    ("Tristan Strong Punches a Hole in the Sky", "Kwame Mbalia", "A boy falls into a world of African American folk tales and West African mythology and must save them both."),
    ("Paola Santiago and the River of Tears", "Tehlor Kay Mejia", "A girl must save her friends from the ghost La Llorona using science and Latinx folklore."),
    ("The Dragon Warrior", "Katie Zhao", "A Chinese American girl discovers she is destined to be a dragon warrior and save the heavenly realm."),
    ("Ghost", "Jason Reynolds", "A troubled boy discovers a talent for sprinting and joins an elite track team that changes his life."),
    ("Brown Girl Dreaming", "Jacqueline Woodson", "A memoir in verse about growing up as an African American in the 1960s and 1970s."),
    ("Amal Unbound", "Aisha Saeed", "A Pakistani girl must fight for her right to an education after being forced into indentured servitude."),
    ("The Stars Beneath Our Feet", "David Barclay Moore", "A boy copes with his brother's death by building an elaborate LEGO city in his Harlem community center."),
    ("Sal and Gabi Break the Universe", "Carlos Hernandez", "A magician and a tech whiz accidentally tear holes between parallel universes in their Miami school."),
    ("A Wish in the Dark", "Christina Soontornvat", "Inspired by Les Miserables, a Thai-inspired fantasy about a boy born in prison who escapes to find justice."),
    ("Starfish", "Lisa Fipps", "A girl bullied for being fat finds her voice and learns to stand up for herself with help from a new friend."),
    ("Other Words for Home", "Jasmine Warga", "A Syrian girl navigates life in a new country while worrying about the family she left behind."),
    ("The Year of the Dog", "Grace Lin", "A Taiwanese American girl finds her identity through art, friendship, and Chinese culture."),
]

YOUNG_ADULT = [
    ("The Hunger Games", "Suzanne Collins", "A teenager volunteers to fight to the death in a televised competition to save her sister."),
    ("Six of Crows", "Leigh Bardugo", "Six dangerous outcasts must pull off an impossible heist in a world of magic and grisha."),
    ("Children of Blood and Bone", "Tomi Adeyemi", "A young girl fights to restore magic to her West African-inspired land after it was brutally suppressed."),
    ("The Hate U Give", "Angie Thomas", "A girl witnesses her unarmed friend being shot by police and must find her voice amid community tensions."),
    ("They Both Die at the End", "Adam Silvera", "Two teens receive calls telling them they will die today and decide to spend their last day together."),
    ("Legendborn", "Tracy Deonn", "A girl at a prestigious university discovers a secret society of Arthurian magic users and her own hidden powers."),
    ("Fable", "Adrienne Young", "An orphaned girl must survive as a diver on a remote island before sailing to find her father."),
    ("Sadie", "Courtney Summers", "A girl sets out to find the person responsible for her sister's murder in this dual-narrative thriller."),
    ("Clap When You Land", "Elizabeth Acevedo", "Two half-sisters who did not know the other existed must navigate grief when their father dies in a plane crash."),
    ("Firekeeper's Daughter", "Angeline Boulley", "A biracial Ojibwe teen goes undercover to investigate drug dealers exploiting her reservation."),
    ("With the Fire on High", "Elizabeth Acevedo", "A teen mother pursues her dream of becoming a chef while balancing school and raising her daughter."),
    ("The Gilded Ones", "Namina Forna", "A girl who bleeds gold is recruited into an army of supernatural warriors defending her West African kingdom."),
    ("Darius the Great Is Not Okay", "Adib Khorram", "An Iranian American teen with depression visits Iran for the first time and finds an unexpected best friend."),
    ("We Hunt the Flame", "Hafsah Faizal", "A girl who disguises herself as a man to hunt for her starving village must quest with a prince to restore magic."),
    ("Iron Widow", "Xiran Jay Zhao", "A girl in a Chinese-inspired world pilots a giant mecha and fights back against a system that sacrifices women."),
    ("The Marrow Thieves", "Cherie Dimaline", "In a future where Indigenous people are hunted for their ability to dream, a boy fights to protect his community."),
    ("Ace of Spades", "Faridah Abike-Iyimide", "Two Black students at an elite private school receive anonymous messages threatening to reveal their darkest secrets."),
    ("A Deadly Education", "Naomi Novik", "A student at a school for young sorcerers must survive without any allies in a graduation that is truly kill or be killed."),
    ("Sorcery of Thorns", "Margaret Rogerson", "An apprentice librarian must team up with a sorcerer to stop a centuries-old conspiracy threatening the great libraries."),
    ("An Ember in the Ashes", "Sabaa Tahir", "A slave and a soldier cross paths in a brutal military academy in this fantasy inspired by ancient Rome."),
    ("House of Salt and Sorrows", "Erin A. Craig", "One of twelve sisters investigates the mysterious deaths plaguing her family in their seaside manor."),
    ("Daughter of the Moon Goddess", "Sue Lynn Tan", "The daughter of a goddess raised in hiding must free her mother by serving the cruel Celestial Emperor."),
    ("A Psalm for the Wild-Built", "Becky Chambers", "A tea monk and a wild robot embark on a philosophical journey through a rewilded world."),
    ("Cemetery Boys", "Aiden Thomas", "A trans boy summons a ghost to prove himself as a brujo to his traditional Latinx family."),
    ("Last Night at the Telegraph Club", "Malinda Lo", "A Chinese American teen in 1950s San Francisco discovers her identity at a lesbian bar."),
    ("The Monsters We Defy", "Leslye Penelope", "A woman in 1920s Washington DC must assemble a ragtag crew to pull off a magical heist."),
    ("These Violent Delights", "Chloe Gong", "A Romeo and Juliet retelling set in 1920s Shanghai with rival gangs and a monster terrorizing the city."),
    ("I'm Not Dying with You Tonight", "Kimberly Jones and Gilly Segal", "Two girls from different backgrounds must rely on each other when a riot breaks out at their school."),
    ("Elatsoe", "Darcie Little Badger", "An asexual Apache teen investigates a supernatural murder in a contemporary America where magic is real."),
    ("Pet", "Akwaeke Emezi", "In a utopian city where monsters have been eradicated, a girl discovers that evil still lurks beneath the surface."),
    ("Cinderella Is Dead", "Kalynn Bayron", "In a dystopian future where Cinderella's story is used to subjugate women, a girl fights for freedom."),
    ("Crier's War", "Nina Varela", "A human servant plots to assassinate the automaton queen she serves, but an unlikely bond threatens her plan."),
    ("The Black Flamingo", "Dean Atta", "A mixed-race gay teen finds his identity through the art of drag in this novel in verse."),
    ("Felix Ever After", "Kacen Callender", "A transgender teen searching for love grapples with identity and self-worth after a transphobic attack."),
    ("The Belles", "Dhonielle Clayton", "In a world where beauty is controlled by magical women called Belles, one Belle discovers the ugly truth."),
    ("Lobizona", "Romina Garber", "An undocumented Argentine American girl discovers she is part of a secret society of magical creatures."),
    ("Patron Saints of Nothing", "Randy Ribay", "A Filipino American teen travels to the Philippines to investigate his cousin's death during the war on drugs."),
    ("When No One Is Watching", "Alyssa Cole", "A woman researching the history of her gentrifying Brooklyn neighborhood uncovers a sinister conspiracy."),
    ("Grown", "Tiffany D. Jackson", "A teen singer becomes entangled with a famous R&B artist and discovers the dark side of stardom."),
    ("Concrete Rose", "Angie Thomas", "The prequel to The Hate U Give follows a teen father navigating gang life in a tough neighborhood."),
    ("Tyler Johnson Was Here", "Jay Coles", "A teen's twin brother is killed by police, and he must fight for justice while processing his grief."),
    ("Dear Martin", "Nic Stone", "A prep school teen starts writing letters to Martin Luther King Jr. after a violent encounter with police."),
    ("A Good Girl's Guide to Murder", "Holly Jackson", "A high school student investigates a closed murder case for her senior project and discovers shocking truths."),
    ("One of Us Is Lying", "Karen M. McManus", "Five students enter detention but only four leave alive, and all four had reasons to want the fifth dead."),
    ("We Were Liars", "E. Lockhart", "A privileged teen pieces together the truth about a summer accident on her family's private island."),
    ("Truly Devious", "Maureen Johnson", "A true-crime obsessed student at a boarding school tries to solve a decades-old kidnapping case."),
    ("Monday's Not Coming", "Tiffany D. Jackson", "A girl realizes her best friend has been missing for months and nobody seems to have noticed."),
    ("Scythe", "Neal Shusterman", "In a future where death has been conquered, professional Scythes must carry out population control."),
    ("The Cruel Prince", "Holly Black", "A mortal girl raised in the High Court of Faerie must fight for her place and protect her family."),
    ("House of Hollow", "Krystal Sutherland", "Three sisters who disappeared as children and returned changed must face the sinister force that took them."),
]

NONFICTION_HISTORY = [
    ("The 1619 Project", "Nikole Hannah-Jones", "A groundbreaking exploration of American history reframed through the consequences of slavery."),
    ("Empire of Pain", "Patrick Radden Keefe", "The story of the Sackler dynasty and their role in America's opioid crisis."),
    ("Caste", "Isabel Wilkerson", "An examination of the unspoken caste system that shapes America, comparing it to India and Nazi Germany."),
    ("The Warmth of Other Suns", "Isabel Wilkerson", "The epic story of America's Great Migration told through three unforgettable protagonists."),
    ("Say Nothing", "Patrick Radden Keefe", "A true story of murder and memory in Northern Ireland during the Troubles."),
    ("Killers of the Flower Moon", "David Grann", "The story of the Osage murders in 1920s Oklahoma and the birth of the FBI."),
    ("Stamped from the Beginning", "Ibram X. Kendi", "A history of racist ideas in America from the nation's beginnings to the present."),
    ("The Color of Law", "Richard Rothstein", "A forgotten history of how the US government segregated America through deliberate housing policy."),
    ("These Truths", "Jill Lepore", "A comprehensive single-volume history of the United States from its founding ideals to today."),
    ("All the Shah's Men", "Stephen Kinzer", "The story of the 1953 CIA coup in Iran and its lasting consequences for the Middle East."),
    ("Team of Rivals", "Doris Kearns Goodwin", "The political genius of Abraham Lincoln and how he assembled his cabinet from former adversaries."),
    ("The Devil in the White City", "Erik Larson", "The intertwined stories of a serial killer and the architect of the 1893 Chicago World's Fair."),
    ("1491", "Charles C. Mann", "New revelations about the Americas before Columbus, showing advanced civilizations across the continents."),
    ("Guns, Germs, and Steel", "Jared Diamond", "An exploration of why some civilizations advanced faster than others based on geography and biology."),
    ("A People's History of the United States", "Howard Zinn", "American history told from the perspective of ordinary people rather than political leaders."),
    ("SPQR", "Mary Beard", "A new history of ancient Rome that explores what it meant to be Roman across a thousand years."),
    ("The Silk Roads", "Peter Frankopan", "A new history of the world told through the networks of trade and cultural exchange across Central Asia."),
    ("Sapiens", "Yuval Noah Harari", "A sweeping history of humankind from the Stone Age to the twenty-first century."),
    ("Born in Blood and Fire", "John Charles Chasteen", "A concise history of Latin America from colonization to the modern era."),
    ("The Rise and Fall of the Third Reich", "William L. Shirer", "A comprehensive history of Nazi Germany by a journalist who witnessed its rise firsthand."),
    ("Unbroken", "Laura Hillenbrand", "The incredible true story of Louis Zamperini, an Olympic runner who survived a plane crash and Japanese POW camps."),
    ("The Splendid and the Vile", "Erik Larson", "Winston Churchill's first year as prime minister during the London Blitz of World War II."),
    ("Midnight in Chernobyl", "Adam Higginbotham", "The untold story of the Chernobyl nuclear disaster and its aftermath."),
    ("Dead Wake", "Erik Larson", "The final crossing of the Lusitania and the events that drew America into World War I."),
    ("Hidden Figures", "Margot Lee Shetterly", "The story of the African American women mathematicians who helped win the Space Race."),
]

NONFICTION_SCIENCE = [
    ("The Body", "Bill Bryson", "A witty and fascinating tour of the human body and how it works."),
    ("Entangled Life", "Merlin Sheldrake", "How fungi make our worlds, change our minds, and shape our futures."),
    ("A Short History of Nearly Everything", "Bill Bryson", "A journey through science explaining nearly everything from the Big Bang to civilization."),
    ("The Immortal Life of Henrietta Lacks", "Rebecca Skloot", "The story of the woman whose cancer cells were taken without her knowledge and changed medicine forever."),
    ("Braiding Sweetgrass", "Robin Wall Kimmerer", "A botanist weaves together Indigenous wisdom and scientific knowledge about the natural world."),
    ("The Sixth Extinction", "Elizabeth Kolbert", "An investigation into the current mass extinction event caused by human activity."),
    ("Cosmos", "Carl Sagan", "A journey through the universe exploring the wonder of space, time, and our place in it."),
    ("Silent Spring", "Rachel Carson", "The landmark book that documented the environmental damage caused by pesticides."),
    ("The Emperor of All Maladies", "Siddhartha Mukherjee", "A biography of cancer from its first documented appearances to modern treatments."),
    ("Astrophysics for People in a Hurry", "Neil deGrasse Tyson", "A concise guide to the universe for people who want to understand the cosmos quickly."),
    ("The Gene", "Siddhartha Mukherjee", "An intimate history of the gene and our growing ability to alter genetic code."),
    ("Why We Sleep", "Matthew Walker", "A groundbreaking exploration of sleep's vital importance and how it affects every aspect of our health."),
    ("The Hidden Life of Trees", "Peter Wohlleben", "How trees communicate, cooperate, and care for one another in a hidden social network."),
    ("Breath", "James Nestor", "A scientific exploration of the lost art and science of breathing and its effect on health."),
    ("I Contain Multitudes", "Ed Yong", "How the microbes within us and around us shape our world and our health."),
    ("Algorithms to Live By", "Brian Christian", "How computer algorithms can be applied to everyday human problems and decisions."),
    ("The Elegant Universe", "Brian Greene", "String theory and the quest for a unified theory of the universe explained accessibly."),
    ("Lab Girl", "Hope Jahren", "A memoir by a geobiologist about her life in science and her deep love of plants."),
    ("Longitude", "Dava Sobel", "The true story of the lone genius who solved the greatest scientific problem of his time."),
    ("The Structure of Scientific Revolutions", "Thomas S. Kuhn", "How scientific paradigms shift and transform our understanding of the world."),
    ("Sapiens", "Yuval Noah Harari", "How Homo sapiens came to dominate the earth through cognitive and agricultural revolutions."),
    ("An Immense World", "Ed Yong", "How animal senses reveal the hidden realms around us that humans cannot perceive."),
    ("Exercised", "Daniel Lieberman", "The science of physical activity, rest, and the struggle to move in the modern world."),
    ("Four Thousand Weeks", "Oliver Burkeman", "A radical approach to time management that embraces our finite lives rather than trying to optimize them."),
    ("Under the Banner of Heaven", "Jon Krakauer", "A story of violent faith exploring the dark side of religious fundamentalism in America."),
]

NONFICTION_BIOGRAPHY = [
    ("Becoming", "Michelle Obama", "The former First Lady's memoir covering her roots, her time in the White House, and her public health campaigns."),
    ("Educated", "Tara Westover", "A woman raised in a survivalist family in Idaho eventually earns a PhD from Cambridge University."),
    ("Born a Crime", "Trevor Noah", "Stories from a South African childhood growing up mixed-race during and after apartheid."),
    ("The Autobiography of Malcolm X", "Malcolm X and Alex Haley", "The life story of one of America's most influential civil rights leaders."),
    ("Steve Jobs", "Walter Isaacson", "The definitive biography of Apple's visionary co-founder based on exclusive interviews."),
    ("When Breath Becomes Air", "Paul Kalanithi", "A neurosurgeon confronts his own mortality after a terminal cancer diagnosis."),
    ("I Know Why the Caged Bird Sings", "Maya Angelou", "A memoir of the poet's childhood in the American South, confronting racism and trauma."),
    ("Long Walk to Freedom", "Nelson Mandela", "The autobiography of South Africa's first Black president and his struggle against apartheid."),
    ("The Glass Castle", "Jeannette Walls", "A memoir of growing up with eccentric, nomadic parents who refused to conform to society."),
    ("Just Kids", "Patti Smith", "A memoir of the friendship between Patti Smith and Robert Mapplethorpe in 1960s New York."),
    ("Kitchen Confidential", "Anthony Bourdain", "A behind-the-scenes look at the restaurant industry from one of its most colorful personalities."),
    ("Wild", "Cheryl Strayed", "A woman hikes the Pacific Crest Trail alone to recover from personal tragedy and addiction."),
    ("Greenlights", "Matthew McConaughey", "The actor's unconventional memoir sharing lessons learned from a life lived on his own terms."),
    ("The Diary of a Young Girl", "Anne Frank", "The diary of a Jewish girl hiding from the Nazis in Amsterdam during World War II."),
    ("Bossypants", "Tina Fey", "The comedian and writer's memoir about her journey from awkward teenager to SNL head writer."),
    ("Open", "Andre Agassi", "The tennis champion reveals his complex relationship with the sport and his journey to self-discovery."),
    ("Spare", "Prince Harry", "The Duke of Sussex's memoir recounting his life in the royal family and his decision to step back."),
    ("Crying in H Mart", "Michelle Zauner", "A Korean American woman navigates grief, identity, and her mother's legacy through food."),
    ("Between the World and Me", "Ta-Nehisi Coates", "A letter to the author's teenage son about the reality of being Black in America."),
    ("Men We Reaped", "Jesmyn Ward", "A memoir about five young men the author lost to drugs, accidents, and violence in rural Mississippi."),
    ("I Am Malala", "Malala Yousafzai", "The story of the youngest Nobel Prize laureate and her fight for girls' education."),
    ("Hillbilly Elegy", "J.D. Vance", "A memoir about growing up in a poor Appalachian town and the struggles of the white working class."),
    ("Know My Name", "Chanel Miller", "The survivor of the Stanford sexual assault case reclaims her identity and tells her own story."),
    ("Priestdaddy", "Patricia Lockwood", "A poet's hilarious memoir about moving back in with her Catholic priest father and gun-loving family."),
    ("The Year of Magical Thinking", "Joan Didion", "A memoir about the year following the death of the author's husband and her daughter's illness."),
]

NONFICTION_SELFHELP = [
    ("Atomic Habits", "James Clear", "Practical strategies for building good habits and breaking bad ones through tiny changes."),
    ("Thinking, Fast and Slow", "Daniel Kahneman", "A Nobel laureate reveals the two systems that drive the way we think and make decisions."),
    ("The Power of Now", "Eckhart Tolle", "A guide to spiritual enlightenment through living in the present moment."),
    ("Daring Greatly", "Brene Brown", "How the courage to be vulnerable transforms our personal and professional lives."),
    ("Quiet", "Susan Cain", "The power of introverts in a world that cannot stop talking."),
    ("The Subtle Art of Not Giving a F*ck", "Mark Manson", "A counterintuitive approach to living a good life by choosing what to care about."),
    ("Man's Search for Meaning", "Viktor E. Frankl", "A Holocaust survivor's reflections on finding purpose in the most terrible circumstances."),
    ("The 7 Habits of Highly Effective People", "Stephen R. Covey", "Timeless principles for personal and professional effectiveness."),
    ("Grit", "Angela Duckworth", "The power of passion and perseverance in achieving long-term goals."),
    ("Mindset", "Carol S. Dweck", "How a growth mindset can help you achieve your potential in every area of life."),
    ("How to Win Friends and Influence People", "Dale Carnegie", "Time-tested advice for building relationships and persuading others."),
    ("The Four Agreements", "Don Miguel Ruiz", "A practical guide to personal freedom based on ancient Toltec wisdom."),
    ("Meditations", "Marcus Aurelius", "The personal writings of the Roman emperor on Stoic philosophy and living a good life."),
    ("The Body Keeps the Score", "Bessel van der Kolk", "How trauma reshapes the body and brain, and innovative treatments for healing."),
    ("Burnout", "Emily Nagoski and Amelia Nagoski", "The secret to unlocking the stress cycle and completing it for better health and well-being."),
    ("Self-Compassion", "Kristin Neff", "The proven power of being kind to yourself instead of striving for perfection."),
    ("Digital Minimalism", "Cal Newport", "A philosophy for technology use that focuses on a small number of carefully selected activities."),
    ("Untamed", "Glennon Doyle", "A memoir about breaking free from expectations and reclaiming your true self."),
    ("Maybe You Should Talk to Someone", "Lori Gottlieb", "A therapist's journey through her own therapy and the healing stories of her patients."),
    ("Set Boundaries, Find Peace", "Nedra Glennon Tawwab", "A guide to reclaiming yourself through establishing healthy personal boundaries."),
    ("The Gifts of Imperfection", "Brene Brown", "Letting go of who you think you should be and embracing who you are."),
    ("Deep Work", "Cal Newport", "Rules for focused success in a distracted world."),
    ("Tiny Beautiful Things", "Cheryl Strayed", "Advice on love and life from the author's years as an advice columnist."),
    ("Year of Yes", "Shonda Rhimes", "How saying yes to everything changed the life of the creator of Grey's Anatomy."),
    ("The Happiness Project", "Gretchen Rubin", "One woman's year-long experiment in testing every principle about happiness she can find."),
]

NONFICTION_COOKING = [
    ("Salt, Fat, Acid, Heat", "Samin Nosrat", "Mastering the elements of good cooking through understanding four fundamental principles."),
    ("The Food Lab", "J. Kenji Lopez-Alt", "The science of cooking explained through experiments and over 300 recipes."),
    ("Jubilee", "Toni Tipton-Martin", "Two centuries of African American cooking celebrating the depth and diversity of Black culinary traditions."),
    ("My Mexico City Kitchen", "Gabriela Camara", "Over 150 recipes from the beloved Mexican restaurant Contramar."),
    ("Ottolenghi Simple", "Yotam Ottolenghi", "130 recipes that are accessible to everyone but still packed with Ottolenghi's signature flavors."),
    ("Milk Street", "Christopher Kimball", "Tuesday nights recipes from the world's cuisines adapted for the American home cook."),
    ("Half Baked Harvest Super Simple", "Tieghan Gerard", "More than 125 recipes that are big on flavor but easy enough for every day."),
    ("The Joy of Cooking", "Irma S. Rombauer", "The definitive American cookbook updated for modern kitchens with hundreds of classic recipes."),
    ("Flavor", "Yotam Ottolenghi", "Over 100 recipes that explore the science behind great flavors and unexpected combinations."),
    ("My Korean Kitchen", "Judy Joo", "Over 100 authentic Korean recipes from traditional kimchi to modern fusion dishes."),
    ("Indian-ish", "Priya Krishna", "Recipes and antics from a modern American family cooking Indian-inspired food."),
    ("Vegetable Kingdom", "Bryant Terry", "A cookbook celebrating vegetables through over 150 recipes inspired by Afro-Asian cuisine."),
    ("In Bibi's Kitchen", "Hawa Hassan", "Recipes from grandmothers of eight African countries celebrating the continent's diverse cuisines."),
    ("The Wok", "J. Kenji Lopez-Alt", "Recipes and techniques for the most versatile pan in your kitchen."),
    ("Mastering the Art of French Cooking", "Julia Child", "The essential cookbook that introduced French cuisine to American home cooks."),
    ("Every Grain of Rice", "Fuchsia Dunlop", "Simple Chinese home cooking with over 150 recipes from the author's years studying in China."),
    ("Six Seasons", "Joshua McFadden", "A new way with vegetables organized by growing season for peak flavor and variety."),
    ("Pasta Grannies", "Vicky Bennison", "Over 75 traditional pasta recipes from Italian grandmothers preserving centuries-old techniques."),
    ("Cook This Book", "Molly Baz", "Techniques that teach you to cook with confidence and make your own delicious meals."),
    ("The Korean Vegan Cookbook", "Joanne Lee Molinaro", "Korean recipes reimagined as vegan dishes with stories of family and identity."),
    ("Nothing Fancy", "Alison Roman", "Unfussy food for having people over without the stress of formal entertaining."),
    ("Dessert Person", "Claire Saffitz", "Recipes and guidance for bakers at every level from the YouTube pastry chef."),
    ("The Defined Dish", "Alex Snodgrass", "Whole30 endorsed healthy and wholesome weeknight recipes the whole family will love."),
    ("Zaitoun", "Yasmin Khan", "Recipes from the Palestinian kitchen celebrating the food culture of a resilient people."),
    ("The Complete Vegetarian Cookbook", "America's Test Kitchen", "Over 700 foolproof vegetarian recipes tested and perfected by America's Test Kitchen."),
]


# ---------------------------------------------------------------------------
# DVD DATA
# ---------------------------------------------------------------------------
DVD_DATA = [
    ("The Shawshank Redemption", "Frank Darabont", "A banker is sentenced to life in prison and forms a life-changing friendship.", "r", 142, "Drama, Prison"),
    ("Spirited Away", "Hayao Miyazaki", "A girl enters a magical world of spirits and must save her parents from a witch.", "pg", 125, "Animation, Fantasy, Japanese"),
    ("Parasite", "Bong Joon-ho", "A poor family schemes to become employed by a wealthy household with devastating consequences.", "r", 132, "Thriller, Drama, Korean"),
    ("The Grand Budapest Hotel", "Wes Anderson", "A legendary concierge and his lobby boy are caught up in theft, murder, and the collapse of a civilization.", "r", 99, "Comedy, Drama, Adventure"),
    ("Get Out", "Jordan Peele", "A young Black man visits his white girlfriend's parents and discovers a sinister secret.", "r", 104, "Horror, Thriller, Social Commentary"),
    ("Coco", "Lee Unkrich", "A boy journeys to the Land of the Dead to find his great-great-grandfather and unlock his family's musical history.", "pg", 105, "Animation, Family, Mexican Culture"),
    ("Moonlight", "Barry Jenkins", "A young man growing up in Miami grapples with his identity and sexuality across three defining chapters.", "r", 111, "Drama, LGBTQ+, Coming of Age"),
    ("Mad Max: Fury Road", "George Miller", "A woman rebels against a tyrannical ruler in a post-apocalyptic wasteland and joins forces with a drifter.", "r", 120, "Action, Science Fiction, Post-Apocalyptic"),
    ("Lady Bird", "Greta Gerwig", "A teenager navigates her final year of high school and her complicated relationship with her mother.", "r", 94, "Comedy, Drama, Coming of Age"),
    ("The Shape of Water", "Guillermo del Toro", "A mute janitor in a government laboratory falls in love with an amphibious creature held captive there.", "r", 123, "Fantasy, Romance, Drama"),
    ("Roma", "Alfonso Cuaron", "A domestic worker in 1970s Mexico City navigates personal turmoil against a backdrop of political upheaval.", "r", 135, "Drama, Foreign Language, Mexican"),
    ("Jojo Rabbit", "Taika Waititi", "A young German boy whose imaginary friend is Adolf Hitler discovers his mother is hiding a Jewish girl.", "pg13", 108, "Comedy, Drama, World War II"),
    ("Marriage Story", "Noah Baumbach", "A couple going through a coast-to-coast divorce discovers the complexity of separating lives built together.", "r", 137, "Drama, Romance, Divorce"),
    ("Minari", "Lee Isaac Chung", "A Korean American family moves to rural Arkansas in pursuit of the American Dream.", "pg13", 115, "Drama, Family, Immigration"),
    ("Nomadland", "Chloe Zhao", "A woman lives as a modern nomad in a van after the economic collapse of her company town.", "r", 108, "Drama, American West"),
    ("The Father", "Florian Zeller", "An aging man dealing with dementia tries to make sense of his shifting reality.", "pg13", 97, "Drama, Aging, Mental Health"),
    ("Sound of Metal", "Darius Marder", "A heavy metal drummer begins losing his hearing and struggles to accept his new reality.", "r", 120, "Drama, Music, Disability"),
    ("Promising Young Woman", "Emerald Fennell", "A woman haunted by a past trauma methodically enacts revenge on predatory men.", "r", 113, "Thriller, Drama, Feminism"),
    ("Another Round", "Thomas Vinterberg", "Four friends test a theory that maintaining a constant level of alcohol improves their lives.", "r", 117, "Comedy, Drama, Danish"),
    ("The Banshees of Inisherin", "Martin McDonagh", "A man on a remote Irish island is devastated when his best friend abruptly ends their lifelong friendship.", "r", 114, "Drama, Comedy, Irish"),
    ("Aftersun", "Charlotte Wells", "A woman reflects on a vacation she took with her father as a child, seeing it with new understanding.", "r", 101, "Drama, Memory, Father-Daughter"),
    ("Triangle of Sadness", "Ruben Ostlund", "A celebrity couple on a luxury cruise find themselves stranded on a desert island with fellow passengers.", "r", 149, "Comedy, Satire, Social Commentary"),
    ("Decision to Leave", "Park Chan-wook", "A detective investigating a mountain climbing death becomes attracted to the victim's mysterious wife.", "pg13", 138, "Mystery, Romance, Korean"),
    ("Women Talking", "Sarah Polley", "Women in an isolated religious colony debate whether to stay and fight or flee after discovering systematic abuse.", "pg13", 104, "Drama, Women's Rights"),
    ("All Quiet on the Western Front", "Edward Berger", "A young German soldier experiences the horrors of World War I on the Western Front.", "r", 148, "War, Drama, German"),
    ("RRR", "S.S. Rajamouli", "Two legendary Indian revolutionaries join forces against the British Empire in 1920s Delhi.", "pg13", 187, "Action, Drama, Indian Cinema"),
    ("Marcel the Shell with Shoes On", "Dean Fleischer Camp", "A tiny shell living with his grandmother makes a documentary about his miniature life.", "pg", 90, "Animation, Comedy, Documentary"),
    ("Turning Red", "Domee Shi", "A thirteen-year-old girl transforms into a giant red panda whenever she gets too excited.", "pg", 100, "Animation, Family, Coming of Age"),
    ("The Whale", "Darren Aronofsky", "A reclusive English teacher suffering from severe obesity attempts to reconnect with his estranged daughter.", "r", 117, "Drama, Family, Redemption"),
    ("Tar", "Todd Field", "A renowned conductor faces accusations that threaten to unravel her career and personal life.", "r", 158, "Drama, Music, Power"),
    ("The Menu", "Mark Mylod", "A couple visits an exclusive restaurant on a remote island where the chef has prepared a shocking final menu.", "r", 107, "Horror, Comedy, Satire"),
    ("Glass Onion", "Rian Johnson", "Detective Blanc investigates a murder mystery on a tech billionaire's private island.", "pg13", 139, "Mystery, Comedy, Thriller"),
    ("Nope", "Jordan Peele", "Residents of a California gulch discover a mysterious presence in the sky above their ranch.", "r", 130, "Horror, Science Fiction, Western"),
    ("Prey", "Dan Trachtenberg", "A skilled Comanche warrior protects her people from a highly evolved alien predator in the 1700s.", "r", 99, "Action, Science Fiction, Indigenous"),
    ("Bones and All", "Luca Guadagnino", "Two young drifters in Reagan-era America discover they share a terrifying compulsion as they fall in love.", "r", 131, "Horror, Romance, Road Trip"),
    ("The Worst Person in the World", "Joachim Trier", "A young woman navigates love and career in contemporary Oslo across twelve chapters and a prologue.", "r", 128, "Drama, Romance, Norwegian"),
    ("Flee", "Jonas Poher Rasmussen", "An Afghan refugee recounts his harrowing journey to Denmark through animation in this documentary.", "pg13", 89, "Documentary, Animation, Refugee"),
    ("Drive My Car", "Ryusuke Hamaguchi", "A theater director grieving his wife's death finds an unexpected connection with his young chauffeur.", "pg13", 179, "Drama, Japanese, Literature"),
    ("The Power of the Dog", "Jane Campion", "A domineering rancher in 1920s Montana wages a campaign of terror against his brother's new wife and son.", "r", 126, "Western, Drama, Psychological"),
    ("CODA", "Sian Heder", "The only hearing member of a deaf family discovers a passion for singing that could take her away from them.", "pg13", 111, "Drama, Family, Deaf Culture"),
    ("Encanto", "Jared Bush and Byron Howard", "A young Colombian woman discovers she is the only member of her magical family without special powers.", "pg", 102, "Animation, Family, Colombian"),
    ("The Lost Daughter", "Maggie Gyllenhaal", "A woman's beach vacation takes a dark turn as she becomes obsessed with a young mother and daughter.", "r", 121, "Drama, Psychological, Motherhood"),
    ("Licorice Pizza", "Paul Thomas Anderson", "A teen actor and an aspiring photographer navigate first love in 1970s San Fernando Valley.", "r", 133, "Comedy, Romance, Coming of Age"),
    ("Spencer", "Pablo Larrain", "Princess Diana spends a weekend at the Queen's estate and decides to end her marriage to Prince Charles.", "r", 117, "Drama, Biography, Royal Family"),
    ("The Hand of God", "Paolo Sorrentino", "A boy growing up in 1980s Naples finds his life transformed by the arrival of soccer legend Diego Maradona.", "r", 130, "Drama, Coming of Age, Italian"),
    ("Dune", "Denis Villeneuve", "A brilliant young man must travel to the most dangerous planet in the universe to ensure his family's future.", "pg13", 155, "Science Fiction, Adventure, Epic"),
    ("The French Dispatch", "Wes Anderson", "An anthology of stories published in a fictional American magazine set in a French city.", "r", 107, "Comedy, Drama, Anthology"),
    ("Pig", "Michael Sarnoski", "A reclusive truffle hunter in Oregon searches for his beloved foraging pig after she is kidnapped.", "r", 92, "Drama, Mystery, Food"),
    ("Judas and the Black Messiah", "Shaka King", "An FBI informant infiltrates the Black Panther Party and befriends its charismatic chairman.", "r", 126, "Drama, Biography, Civil Rights"),
    ("The Mitchells vs. the Machines", "Mike Rianda", "A dysfunctional family's road trip is interrupted by a robot apocalypse and they must save the world.", "pg", 114, "Animation, Comedy, Family, Science Fiction"),
]

# ---------------------------------------------------------------------------
# AUDIOBOOK DATA
# ---------------------------------------------------------------------------
AUDIOBOOK_DATA = [
    ("Project Hail Mary", "Andy Weir", "A lone astronaut must save Earth from extinction while piecing together his lost memories."),
    ("Atomic Habits", "James Clear", "Practical strategies for building good habits and breaking bad ones through tiny changes."),
    ("Where the Crawdads Sing", "Delia Owens", "A girl raised in the marshes of North Carolina becomes a suspect in a local murder."),
    ("Becoming", "Michelle Obama", "The former First Lady recounts her journey from Chicago's South Side to the White House."),
    ("Educated", "Tara Westover", "A woman escapes her survivalist family to earn a PhD from Cambridge University."),
    ("The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", "A reclusive Hollywood star tells the story of her seven marriages and her greatest love."),
    ("Circe", "Madeline Miller", "The story of the witch from Greek mythology who transforms from outcast to powerful goddess."),
    ("Born a Crime", "Trevor Noah", "Stories from a South African childhood growing up mixed-race during apartheid."),
    ("Sapiens", "Yuval Noah Harari", "A sweeping history of humankind from the Stone Age to the Silicon Age."),
    ("The Midnight Library", "Matt Haig", "A woman discovers a library between life and death where she can try alternate lives."),
    ("Dune", "Frank Herbert", "A noble family takes control of a desert planet with the universe's most valuable resource."),
    ("The House in the Cerulean Sea", "TJ Klune", "A caseworker discovers magic and love at an orphanage for magical children."),
    ("Pachinko", "Min Jin Lee", "Four generations of a Korean family navigate discrimination and identity in Japan."),
    ("A Gentleman in Moscow", "Amor Towles", "A Russian count under house arrest lives for thirty years in a luxury hotel."),
    ("The Vanishing Half", "Brit Bennett", "Twin sisters choose very different paths, one passing as white, the other embracing her heritage."),
    ("Normal People", "Sally Rooney", "Two Irish teenagers from different backgrounds forge a deep connection over several years."),
    ("Daisy Jones & The Six", "Taylor Jenkins Reid", "A rock band's rise and dramatic breakup in the 1970s told through oral history."),
    ("Klara and the Sun", "Kazuo Ishiguro", "An Artificial Friend observes the world and learns about the nature of human love."),
    ("The Silent Patient", "Alex Michaelides", "A painter who shot her husband and stopped speaking becomes the obsession of her therapist."),
    ("Gone Girl", "Gillian Flynn", "A wife disappears on her wedding anniversary and her husband becomes the prime suspect."),
    ("The Hunger Games", "Suzanne Collins", "A teenager volunteers for a deadly televised competition to save her younger sister."),
    ("The Hate U Give", "Angie Thomas", "A girl witnesses her unarmed friend being shot by police and must find her voice."),
    ("Verity", "Colleen Hoover", "A writer discovers a horrifying manuscript that blurs the line between fiction and reality."),
    ("The Alchemist", "Paulo Coelho", "A shepherd boy travels from Spain to Egypt searching for treasure and finding wisdom."),
    ("Greenlights", "Matthew McConaughey", "The actor shares lessons learned from a life lived on his own unconventional terms."),
    ("Station Eleven", "Emily St. John Mandel", "A traveling Shakespeare troupe performs for survivors in a post-pandemic world."),
    ("The Goldfinch", "Donna Tartt", "A boy escapes a museum bombing with a masterwork painting that shapes his destiny."),
    ("A Little Life", "Hanya Yanagihara", "Four friends in New York navigate ambition and trauma over thirty years."),
    ("The Testaments", "Margaret Atwood", "The long-awaited sequel to The Handmaid's Tale told by three women in Gilead."),
    ("Such a Fun Age", "Kiley Reid", "A young Black babysitter and her white employer navigate race and performative allyship."),
    ("Mexican Gothic", "Silvia Moreno-Garcia", "A socialite investigates dark secrets at a crumbling estate in 1950s Mexico."),
    ("The Thursday Murder Club", "Richard Osman", "Four retirees meet weekly to investigate unsolved crimes and solve a real murder."),
    ("The Maid", "Nita Prose", "A hotel maid with a unique perspective discovers a dead body and becomes the prime suspect."),
    ("Lessons in Chemistry", "Bonnie Garmus", "A 1960s chemist turned cooking show host challenges the status quo."),
    ("Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", "Two friends build a video game empire over decades of creative partnership."),
    ("Demon Copperhead", "Barbara Kingsolver", "A boy in Appalachia navigates foster care and the opioid crisis in this Dickens retelling."),
    ("All the Light We Cannot See", "Anthony Doerr", "A blind French girl and a German boy's paths collide in occupied France during World War II."),
    ("The Night Circus", "Erin Morgenstern", "Two young magicians are pitted against each other in a mysterious competition within a magical circus."),
    ("Anxious People", "Fredrik Backman", "A failed bank robber takes hostages during an apartment open house, connecting strangers."),
    ("Big Little Lies", "Liane Moriarty", "Three mothers at a school trivia night become involved in a murder investigation."),
    ("The Dutch House", "Ann Patchett", "Two siblings obsess over the house they grew up in and the mother who left them."),
    ("Hamnet", "Maggie O'Farrell", "A reimagining of the story behind Shakespeare's son and the power of art to transcend grief."),
    ("Piranesi", "Susanna Clarke", "A man in a vast house of infinite halls seeks the truth about his existence."),
    ("Red, White & Royal Blue", "Casey McQuiston", "The First Son of the US falls for the Prince of Wales in a secret romance."),
    ("The Personal Librarian", "Marie Benedict", "The first female librarian at the Morgan Library navigates a secret identity in Gilded Age New York."),
    ("Shuggie Bain", "Douglas Stuart", "A boy in 1980s Glasgow tries to be the perfect son to his alcoholic mother."),
    ("The Great Alone", "Kristin Hannah", "A family's move to Alaska in the 1970s tests everything they know about survival and love."),
    ("Dark Matter", "Blake Crouch", "A physicist is abducted into an alternate version of his life and fights to return."),
    ("The Invisible Life of Addie LaRue", "V.E. Schwab", "A woman cursed to be forgotten by everyone she meets lives for three hundred years."),
    ("Braiding Sweetgrass", "Robin Wall Kimmerer", "A botanist weaves Indigenous wisdom and scientific knowledge about the natural world."),
]

# ---------------------------------------------------------------------------
# CD DATA
# ---------------------------------------------------------------------------
CD_DATA = [
    ("Abbey Road", "The Beatles", 17, "Rock, Pop", "The Beatles' iconic final recorded album featuring Come Together and Here Comes the Sun."),
    ("Rumours", "Fleetwood Mac", 11, "Rock, Pop", "The classic album born from personal turmoil featuring Go Your Own Way and Dreams."),
    ("Kind of Blue", "Miles Davis", 5, "Jazz", "The best-selling jazz album of all time, a masterpiece of modal jazz."),
    ("Back to Black", "Amy Winehouse", 11, "Soul, R&B, Jazz", "Amy Winehouse's critically acclaimed second album featuring Rehab and Back to Black."),
    ("Lemonade", "Beyonce", 12, "R&B, Pop, Hip-Hop", "A visual album exploring infidelity, Black womanhood, and resilience."),
    ("To Pimp a Butterfly", "Kendrick Lamar", 16, "Hip-Hop, Jazz Rap", "A genre-bending exploration of race, politics, and identity in America."),
    ("Blue", "Joni Mitchell", 10, "Folk, Singer-Songwriter", "One of the greatest albums ever made, featuring deeply personal folk songs."),
    ("Thriller", "Michael Jackson", 9, "Pop, R&B, Rock", "The best-selling album of all time with seven hit singles."),
    ("OK Computer", "Radiohead", 12, "Alternative Rock, Art Rock", "A landmark album exploring technology, alienation, and modern anxiety."),
    ("Purple Rain", "Prince", 9, "Pop, Rock, Funk", "The soundtrack to Prince's semi-autobiographical film featuring When Doves Cry."),
    ("Nevermind", "Nirvana", 12, "Grunge, Alternative Rock", "The album that brought grunge to the mainstream with Smells Like Teen Spirit."),
    ("The Rise and Fall of Ziggy Stardust", "David Bowie", 11, "Glam Rock, Art Rock", "Bowie's concept album about an alien rock star."),
    ("A Love Supreme", "John Coltrane", 4, "Jazz, Spiritual Jazz", "A deeply spiritual four-part jazz suite considered Coltrane's masterwork."),
    ("Blonde", "Frank Ocean", 17, "R&B, Art Pop", "Frank Ocean's critically acclaimed exploration of love, identity, and memory."),
    ("Ctrl", "SZA", 14, "R&B, Neo-Soul", "SZA's debut album exploring relationships, self-doubt, and empowerment."),
    ("Igor", "Tyler, the Creator", 12, "Hip-Hop, Neo-Soul, Synth-Pop", "A genre-defying album about unrequited love and heartbreak."),
    ("Melodrama", "Lorde", 11, "Art Pop, Electropop", "Lorde's sophomore album about the highs and lows of youth and heartbreak."),
    ("El Mal Querer", "Rosalia", 11, "Flamenco, Electronic, Pop", "A groundbreaking album fusing flamenco with electronic and urban music."),
    ("When We All Fall Asleep, Where Do We Go?", "Billie Eilish", 14, "Pop, Electropop, Dark Pop", "Billie Eilish's debut album of whispered vocals and bass-heavy production."),
    ("Punisher", "Phoebe Bridgers", 11, "Indie Rock, Folk", "A critically acclaimed album of haunting songs about grief, depression, and connection."),
    ("Fetch the Bolt Cutters", "Fiona Apple", 13, "Art Rock, Experimental", "A percussive, experimental album about freedom and female rage."),
    ("DAMN.", "Kendrick Lamar", 14, "Hip-Hop, Rap", "A Pulitzer Prize-winning album exploring wickedness, weakness, and loyalty."),
    ("AM", "Arctic Monkeys", 12, "Indie Rock, Stoner Rock", "The Sheffield band's R&B-influenced album featuring Do I Wanna Know."),
    ("Lemonade", "Beyonce", 12, "R&B, Pop", "Beyonce's visual album about betrayal, empowerment, and Black womanhood."),
    ("Future Nostalgia", "Dua Lipa", 11, "Disco, Pop, Dance", "A retro-futuristic dance-pop album featuring Don't Start Now and Levitating."),
    ("After Hours", "The Weeknd", 14, "R&B, Synth-Pop, New Wave", "A dark and cinematic album featuring Blinding Lights and Save Your Tears."),
    ("NFR!", "Lana Del Rey", 14, "Soft Rock, Baroque Pop", "A critically acclaimed album of melancholic Americana and introspective songwriting."),
    ("Folklore", "Taylor Swift", 16, "Indie Folk, Alternative Rock", "Taylor Swift's surprise folk-inspired album written during quarantine."),
    ("Evermore", "Taylor Swift", 15, "Indie Folk, Alternative Rock", "The companion album to Folklore continuing Swift's exploration of storytelling and folk music."),
    ("1989 (Taylor's Version)", "Taylor Swift", 21, "Synth-Pop, Pop", "Taylor Swift's re-recorded version of her iconic pop album with vault tracks."),
    ("Happier Than Ever", "Billie Eilish", 16, "Pop, Indie Pop", "Billie Eilish's introspective second album exploring fame, body image, and heartbreak."),
    ("Sour", "Olivia Rodrigo", 11, "Pop Rock, Pop Punk", "A debut album of raw heartbreak anthems including Drivers License and Good 4 U."),
    ("An Evening with Silk Sonic", "Silk Sonic", 9, "Soul, R&B, Funk", "Bruno Mars and Anderson .Paak's tribute to classic 1970s soul and R&B."),
    ("Planet Her", "Doja Cat", 14, "Pop, Dance, Afrobeats", "A genre-blending album showcasing Doja Cat's versatility and pop instincts."),
    ("Solar Power", "Lorde", 12, "Soft Rock, Psychedelic Pop", "Lorde's sun-drenched third album about fame, nature, and growing up."),
    ("Positions", "Ariana Grande", 14, "R&B, Pop", "Ariana Grande's sixth album exploring love and vulnerability."),
    ("Justice", "Justin Bieber", 16, "Pop, R&B", "Bieber's album inspired by Martin Luther King Jr. featuring Peaches and Ghost."),
    ("30", "Adele", 12, "Pop, Soul, Ballad", "Adele's comeback album documenting heartbreak and self-discovery after her divorce."),
    ("The Tortured Poets Department", "Taylor Swift", 31, "Synth-Pop, Folk Pop", "Swift's eleventh album exploring heartbreak and self-reflection."),
    ("Cowboy Carter", "Beyonce", 27, "Country, R&B, Pop", "Beyonce's genre-defying country album blending country, pop, and R&B influences."),
    ("Hit Me Hard and Soft", "Billie Eilish", 10, "Pop, Alternative", "Billie Eilish's third album featuring introspective lyrics and experimental production."),
    ("SOS", "SZA", 23, "R&B, Neo-Soul", "SZA's sophomore album exploring themes of love, loss, and independence."),
    ("Un Verano Sin Ti", "Bad Bunny", 23, "Reggaeton, Latin Pop", "Bad Bunny's summer-themed album blending reggaeton, dembow, and indie pop."),
    ("Mr. Morale & The Big Steppers", "Kendrick Lamar", 18, "Hip-Hop, Rap", "Kendrick Lamar's deeply introspective double album examining therapy and accountability."),
    ("Renaissance", "Beyonce", 16, "Dance, House, Disco", "Beyonce's dance-influenced album celebrating Black and queer dance culture."),
    ("Harry's House", "Harry Styles", 13, "Pop, Soft Rock", "Harry Styles' third album exploring domesticity, identity, and intimacy."),
    ("Midnights", "Taylor Swift", 13, "Pop, Electropop", "A collection of music written in the middle of sleepless nights."),
    ("GNX", "Kendrick Lamar", 12, "Hip-Hop, West Coast Rap", "Kendrick Lamar's surprise album reasserting his dominance in West Coast hip-hop."),
    ("Brat", "Charli XCX", 15, "Hyperpop, Dance, Electronic", "Charli XCX's critically acclaimed album of raw, unfiltered club music and self-reflection."),
    ("Hozier (Unreal Unearth)", "Hozier", 16, "Indie Folk, Rock", "Hozier's third album inspired by Dante's Inferno exploring love and mythology."),
]

# ---------------------------------------------------------------------------
# MAGAZINE DATA
# ---------------------------------------------------------------------------
MAGAZINE_TITLES = [
    ("National Geographic", "National Geographic Partners", "Science, Geography, Photography, Nature"),
    ("The New Yorker", "Conde Nast", "Literature, Journalism, Culture, Politics"),
    ("Scientific American", "Springer Nature", "Science, Technology, Research, Innovation"),
    ("Wired", "Conde Nast", "Technology, Culture, Innovation, Digital"),
    ("The Atlantic", "The Atlantic Monthly Group", "Politics, Culture, Literature, Ideas"),
    ("Time", "Time USA", "News, Politics, Culture, World Events"),
    ("Smithsonian", "Smithsonian Institution", "History, Science, Art, Culture"),
    ("Popular Science", "Bonnier Corporation", "Science, Technology, Innovation, DIY"),
    ("Architectural Digest", "Conde Nast", "Architecture, Interior Design, Home, Lifestyle"),
    ("Bon Appetit", "Conde Nast", "Food, Cooking, Restaurants, Culture"),
    ("The Economist", "Economist Group", "Economics, Business, Politics, World Affairs"),
    ("Harper's Magazine", "Harper's Magazine Foundation", "Literature, Politics, Culture, Essays"),
    ("Poetry Magazine", "Poetry Foundation", "Poetry, Literature, Arts, Culture"),
    ("Foreign Affairs", "Council on Foreign Relations", "International Relations, Politics, Economics"),
    ("MIT Technology Review", "Massachusetts Institute of Technology", "Technology, Innovation, AI, Science"),
    ("Nature", "Springer Nature", "Science, Research, Biology, Physics"),
    ("Consumer Reports", "Consumer Reports Inc.", "Product Reviews, Consumer Advocacy, Health"),
    ("Rolling Stone", "Penske Media Corporation", "Music, Pop Culture, Politics, Entertainment"),
    ("Vanity Fair", "Conde Nast", "Pop Culture, Fashion, Politics, Hollywood"),
    ("National Parks Magazine", "National Parks Conservation Association", "Nature, Conservation, Parks, Travel"),
]

# ---------------------------------------------------------------------------
# GAME DATA
# ---------------------------------------------------------------------------
GAME_DATA = [
    ("Settlers of Catan", "Board Game", "3-4 players", "Strategy, Resource Management", "Trade, build, and settle the island of Catan in this classic strategy game."),
    ("Ticket to Ride", "Board Game", "2-5 players", "Strategy, Route Building", "Build railway routes across the country connecting cities."),
    ("Wingspan", "Board Game", "1-5 players", "Strategy, Engine Building", "Attract birds to your wildlife preserve in this engine-building game."),
    ("Pandemic", "Board Game", "2-4 players", "Cooperative, Strategy", "Work together to cure four diseases spreading across the globe."),
    ("Codenames", "Board Game", "2-8 players", "Party, Word Game", "Give one-word clues to help teammates identify secret agents."),
    ("Azul", "Board Game", "2-4 players", "Abstract, Tile Placement", "Draft colorful tiles to decorate the walls of the Royal Palace of Evora."),
    ("Splendor", "Board Game", "2-4 players", "Strategy, Engine Building", "Collect gems and build your jewelry empire to attract noble patrons."),
    ("Carcassonne", "Board Game", "2-5 players", "Tile Placement, Strategy", "Build a medieval landscape of cities, roads, and fields one tile at a time."),
    ("7 Wonders", "Board Game", "2-7 players", "Card Drafting, Civilization", "Lead an ancient civilization and build one of the seven wonders of the world."),
    ("Dixit", "Board Game", "3-8 players", "Party, Storytelling", "Use beautifully illustrated cards to tell stories and guess others' tales."),
    ("Scrabble", "Board Game", "2-4 players", "Word Game, Strategy", "Form words on the board to score points with letter tiles."),
    ("Chess Set (Tournament Quality)", "Board Game", "2 players", "Strategy, Abstract", "Tournament-quality chess set with weighted pieces and folding board."),
    ("Dominion", "Board Game", "2-4 players", "Deck Building, Strategy", "Build a deck of kingdom cards to become the most powerful monarch."),
    ("Betrayal at House on the Hill", "Board Game", "3-6 players", "Horror, Exploration", "Explore a haunted mansion that changes every game, until one player becomes the traitor."),
    ("Clue", "Board Game", "3-6 players", "Mystery, Deduction", "Solve a murder mystery by determining the suspect, weapon, and room."),
    ("Risk", "Board Game", "2-6 players", "Strategy, War Game", "Conquer territories and defeat opponents in this classic global domination game."),
    ("Monopoly", "Board Game", "2-8 players", "Economic, Family", "Buy, sell, and trade properties to become the wealthiest player."),
    ("Trivial Pursuit", "Board Game", "2-6 players", "Trivia, Party", "Answer questions across six categories to fill your pie and win."),
    ("Exploding Kittens", "Card Game", "2-5 players", "Party, Card Game", "A Russian roulette-style card game featuring kittens and explosions."),
    ("Jenga", "Board Game", "1-8 players", "Dexterity, Party", "Remove blocks from a tower and stack them on top without toppling it."),
    ("Connect Four", "Board Game", "2 players", "Abstract, Family", "Drop colored discs into a grid and be the first to connect four in a row."),
    ("Guess Who?", "Board Game", "2 players", "Deduction, Family", "Ask yes-or-no questions to identify your opponent's mystery character."),
    ("Sorry!", "Board Game", "2-4 players", "Family, Race", "Race your pawns around the board and bump your opponents back to start."),
    ("Battleship", "Board Game", "2 players", "Strategy, Guessing", "Locate and sink your opponent's fleet of ships on a hidden grid."),
    ("Candy Land", "Board Game", "2-4 players", "Family, Children's", "Travel through a colorful candy-themed world in this classic children's game."),
    ("Uno", "Card Game", "2-10 players", "Card Game, Family", "Match colors and numbers while using action cards to disrupt opponents."),
    ("Cranium", "Board Game", "4-16 players", "Party, Trivia, Creative", "Compete in activities spanning trivia, wordplay, sculpting, and performance."),
    ("The Game of Life", "Board Game", "2-4 players", "Family, Simulation", "Navigate life's milestones from college to retirement."),
    ("Pictionary", "Board Game", "3-16 players", "Party, Drawing", "Draw clues and guess what your teammates are sketching before time runs out."),
    ("Boggle", "Board Game", "1-8 players", "Word Game, Speed", "Find as many words as possible in a grid of randomly placed letters."),
    ("Nintendo Switch Sports", "Nintendo Switch", "1-4 players", "Sports, Party", "Play tennis, bowling, soccer, and more with motion controls."),
    ("Mario Kart 8 Deluxe", "Nintendo Switch", "1-4 players", "Racing, Party", "Race through creative tracks with beloved Nintendo characters."),
    ("Animal Crossing: New Horizons", "Nintendo Switch", "1-8 players", "Simulation, Relaxation", "Build and customize your own island paradise in this relaxing life simulation."),
    ("Stardew Valley", "Nintendo Switch", "1-4 players", "Farming, RPG", "Inherit a farm and build a new life in the countryside."),
    ("The Legend of Zelda: Tears of the Kingdom", "Nintendo Switch", "1 player", "Action, Adventure", "Explore a vast world above and below Hyrule in this epic adventure."),
    ("Overcooked! 2", "Nintendo Switch", "1-4 players", "Cooperative, Cooking", "Work together to prepare meals in increasingly chaotic kitchens."),
    ("It Takes Two", "PlayStation 5", "2 players", "Cooperative, Adventure", "A couple turned into dolls must work together to fix their relationship."),
    ("Minecraft", "Multiple Platforms", "1-8 players", "Sandbox, Survival", "Build, explore, and survive in a procedurally generated block world."),
    ("Fortnite", "Multiple Platforms", "1-100 players", "Battle Royale, Action", "Compete to be the last player standing in this battle royale game."),
    ("Among Us", "Multiple Platforms", "4-15 players", "Social Deduction, Party", "Complete tasks on a spaceship while identifying the impostor among the crew."),
    ("Just Dance 2024", "Multiple Platforms", "1-6 players", "Dance, Music", "Follow on-screen dance moves to popular songs for a fun workout."),
    ("Roblox", "Multiple Platforms", "1-100 players", "Sandbox, Social", "Play millions of user-created games and experiences in this online platform."),
    ("Pokemon Scarlet and Violet", "Nintendo Switch", "1-4 players", "RPG, Adventure", "Explore an open-world region and catch Pokemon in this latest generation."),
    ("Super Smash Bros. Ultimate", "Nintendo Switch", "1-8 players", "Fighting, Party", "Battle with over 80 Nintendo characters in this ultimate fighting game."),
    ("Splatoon 3", "Nintendo Switch", "1-8 players", "Shooter, Party", "Cover the arena in ink and splat opponents in colorful turf wars."),
    ("Ring Fit Adventure", "Nintendo Switch", "1 player", "Fitness, RPG", "Exercise through an adventure RPG using a resistance ring controller."),
    ("Brain Age: Nintendo Switch", "Nintendo Switch", "1 player", "Puzzle, Education", "Train your brain with daily exercises in math, reading, and memory."),
    ("Wii Sports Resort", "Nintendo Wii", "1-4 players", "Sports, Party", "Play twelve sports activities on a tropical island using motion controls."),
    ("Rock Band 4", "Multiple Platforms", "1-4 players", "Music, Party", "Form a band and play guitar, drums, and vocals to popular songs."),
    ("Dance Dance Revolution", "Multiple Platforms", "1-2 players", "Dance, Rhythm", "Step on directional arrows in time with music on a dance pad."),
]

# ---------------------------------------------------------------------------
# EQUIPMENT/KIT DATA
# ---------------------------------------------------------------------------
EQUIPMENT_DATA = [
    ("Celestron StarSense Explorer Telescope", "equipment", "Celestron", "22460", "8-inch Dobsonian telescope with smartphone app for stargazing. Includes eyepieces and star chart.", "Astronomy, STEM, Science Equipment", "46 x 18 x 18 inches", None, None),
    ("3D Printer Time Reservation (2 hours)", "equipment", "Prusa", "MK4S", "Reserve 2 hours of 3D printing time. Staff assistance available. Filament included.", "Makerspace, 3D Printing, STEM, Technology", None, None, None),
    ("Singer Heavy Duty Sewing Machine", "equipment", "Singer", "4423", "Heavy-duty sewing machine for in-library use. Includes basic sewing kit and instructional booklet.", "Makerspace, Sewing, Crafts, Textile Arts", "15.5 x 6.25 x 12 inches", None, None),
    ("Cricut Maker 3", "equipment", "Cricut", "Maker3-2007", "Cutting machine for vinyl, paper, fabric, and more. Includes starter materials and access to Design Space.", "Makerspace, Crafts, Cutting Machine, DIY", "22.7 x 7.1 x 6.2 inches", None, None),
    ("Canon EOS R50 Camera Kit", "equipment", "Canon", "EOS-R50", "Mirrorless camera with 18-45mm lens. 24.2 MP sensor. Includes carrying case and SD card.", "Photography, Digital Media, Equipment", "5.2 x 3.7 x 2.7 inches", None, None),
    ("Sony WH-1000XM5 Headphones", "equipment", "Sony", "WH-1000XM5", "Noise-canceling wireless headphones for in-library listening stations.", "Audio, Listening, Technology", None, None, None),
    ("iPad Air with Apple Pencil", "equipment", "Apple", "iPad-Air-M2", "iPad Air with Apple Pencil and keyboard case. Pre-loaded with educational apps.", "Technology, Digital Learning, Tablet", "9.74 x 7.02 x 0.24 inches", None, None),
    ("Raspberry Pi 4 Starter Kit", "equipment", "Raspberry Pi", "Pi4-8GB", "Single-board computer kit with case, power supply, SD card, and beginner's guide.", "STEM, Coding, Electronics, Computer Science", None, None, None),
    ("Arduino Uno Starter Kit", "equipment", "Arduino", "K000007", "Microcontroller board with sensors, LEDs, motors, and project book for learning electronics.", "STEM, Electronics, Coding, Robotics", None, None, None),
    ("Dremel 3000 Rotary Tool", "equipment", "Dremel", "3000-1/25", "Variable-speed rotary tool with 25 accessories for cutting, sanding, and polishing.", "Makerspace, Woodworking, Crafts, Tools", None, None, None),
    ("Brother SE1900 Embroidery Machine", "equipment", "Brother", "SE1900", "Sewing and embroidery machine with 240 built-in stitches and 5x7 embroidery field.", "Makerspace, Sewing, Embroidery, Textile Arts", "21.2 x 15.5 x 11.6 inches", None, None),
    ("Wacom Intuos Pro Drawing Tablet", "equipment", "Wacom", "PTH660", "Professional drawing tablet with pressure-sensitive pen for digital illustration.", "Digital Art, Illustration, Design, Technology", "13.2 x 8.5 x 0.3 inches", None, None),
    ("Rode NT-USB Podcast Microphone", "equipment", "Rode", "NT-USB", "Studio-quality USB condenser microphone for podcasting and voice recording.", "Audio, Podcasting, Media, Technology", None, None, None),
    ("DJI Mini 3 Pro Drone", "equipment", "DJI", "Mini3Pro", "Lightweight camera drone with 4K video. Requires completion of drone safety course.", "Photography, Drone, Aerial, Technology", None, None, None),
    ("Oculus Quest 2 VR Headset", "equipment", "Meta", "Quest2-128", "Virtual reality headset with controllers. Pre-loaded with educational VR experiences.", "Virtual Reality, Technology, Gaming, Education", None, None, None),
    ("Kill A Watt Electricity Monitor", "equipment", "P3", "P4400", "Plug-in electricity usage monitor. Measure the energy consumption of any household device.", "Energy, Conservation, STEM, Home", None, None, None),
    ("Radon Test Kit", "equipment", "First Alert", "RD1", "Professional radon detection kit for home air quality testing. Includes lab analysis.", "Home Safety, Air Quality, Health, Testing", None, None, None),
    ("Thermal Leak Detector", "equipment", "Black+Decker", "TLD100", "Infrared thermometer for finding air leaks and insulation gaps in your home.", "Home Improvement, Energy, Conservation, Tools", None, None, None),
    ("Metal Detector", "equipment", "Garrett", "ACE-250", "Entry-level metal detector for hobby prospecting and treasure hunting.", "Hobby, Outdoor, Recreation, Exploration", None, None, None),
    ("Bicycle Repair Stand", "equipment", "Park Tool", "PCS-10.3", "Professional bicycle repair stand with tool tray for in-library bike maintenance workshops.", "Bicycle, Repair, Tools, Community", None, None, None),
]

KIT_DATA = [
    ("Podcast Recording Kit", "Various", "Complete podcast recording setup: 2 USB microphones, pop filters, headphones, boom arms, and audio interface.", "Audio, Podcasting, Media, Technology",
     "2x Blue Yeti USB Microphones, 2x Audio-Technica ATH-M50x Headphones, 2x Pop Filters, 2x Boom Arms, 1x Focusrite Scarlett 2i2 Audio Interface, Cables, Quick-Start Guide"),
    ("Family Board Game Collection", "Various", "Curated collection of 5 family-friendly board games in a carrying case. Ages 8+.", "Board Games, Family, Games, Recreation",
     "Ticket to Ride, Carcassonne, Splendor, Azul, Dixit, Carrying Case"),
    ("Birdwatching Starter Kit", "Various", "Everything you need for birdwatching: binoculars, field guide, journal, and birdsong identifier.", "Nature, Birds, Outdoor, STEM",
     "Nikon Prostaff Binoculars, Sibley Field Guide to Birds, Birding Journal, Merlin Bird ID App Card, Carrying Case"),
    ("Robotics Learning Kit", "LEGO", "LEGO Mindstorms robotics kit with programmable brick, motors, sensors, and building elements.", "STEM, Robotics, Coding, Education",
     "LEGO Mindstorms EV3 Brick, 3x Servo Motors, Color Sensor, Touch Sensor, Infrared Sensor, USB Cable, Building Elements"),
    ("Cake Decorating Kit", "Wilton", "Complete cake decorating kit with turntable, tips, bags, and instruction booklet.", "Cooking, Baking, Crafts, Recreation",
     "Revolving Cake Stand, 12 Decorating Tips, 24 Disposable Bags, 4 Couplers, Spatula, Instruction Book"),
    ("Digital Music Production Kit", "Various", "MIDI controller, headphones, and software licenses for music production.", "Music, Production, Technology, Creative",
     "Akai MPK Mini MIDI Controller, Audio-Technica ATH-M50x Headphones, Ableton Live Lite License, USB Cable, Quick Start Guide"),
    ("Rock and Mineral Collection", "Various", "Educational collection of 48 specimens with identification cards and magnifying glass.", "Geology, Science, STEM, Education",
     "48 Rock and Mineral Specimens, Identification Cards, Mohs Hardness Scale, Streak Plate, Magnifying Glass, Storage Case"),
    ("Astronomy Observation Kit", "Various", "Portable telescope, star chart, red flashlight, and astronomy guide for stargazing.", "Astronomy, Science, STEM, Outdoor",
     "Celestron Travel Scope 70, Planisphere Star Chart, Red LED Flashlight, NightWatch Astronomy Guide, Carrying Bag"),
    ("Seed Library Starter Kit", "Various", "Collection of heirloom seeds with planting guides and garden journal.", "Gardening, Sustainability, Nature, Community",
     "20 Packets Heirloom Seeds (vegetables, herbs, flowers), Planting Calendar, Garden Journal, Seed Starting Tray, Soil Pellets"),
    ("Language Learning Kit: Spanish", "Various", "Books, flashcards, and audio CDs for learning conversational Spanish.", "Language Learning, Spanish, Education, Culture",
     "Barron's Complete Spanish Course Book, 500 Flashcards, 4 Audio CDs, Phrasebook, Practice Workbook"),
    ("Language Learning Kit: Mandarin", "Various", "Books, flashcards, and audio materials for learning conversational Mandarin Chinese.", "Language Learning, Chinese, Education, Culture",
     "Integrated Chinese Textbook, 500 Character Flashcards, 3 Audio CDs, Writing Practice Book, Phrasebook"),
    ("Weather Station Kit", "Various", "Home weather station with sensors for temperature, humidity, wind, and rain.", "Science, Weather, STEM, Home",
     "AcuRite 5-in-1 Weather Station, Indoor Display Console, Rain Gauge, Wind Vane, Anemometer, Mounting Hardware"),
    ("Calligraphy Starter Set", "Various", "Complete calligraphy set with pens, nibs, ink, and practice guides.", "Art, Calligraphy, Crafts, Writing",
     "3 Calligraphy Pens, 12 Interchangeable Nibs, 4 Ink Colors, Practice Paper Pad, Instruction Guide, Carrying Case"),
    ("Genealogy Research Kit", "Various", "Tools and guides for researching your family history.", "Genealogy, History, Family, Research",
     "Family Tree Chart (poster size), Research Guide Book, Ancestry.com 1-Month Access Card, Archival Document Sleeves, Interview Question Guide"),
    ("Solar System Model Kit", "Various", "Build-your-own motorized solar system model with educational guide.", "Science, Astronomy, STEM, Education",
     "Motorized Orrery Kit, Paint Set, Brushes, Assembly Instructions, Solar System Fact Guide, Display Stand"),
    ("Knitting Starter Kit", "Various", "Everything needed to learn knitting: needles, yarn, stitch markers, and pattern book.", "Crafts, Knitting, Textile Arts, Recreation",
     "3 Sets Bamboo Knitting Needles, 6 Skeins Assorted Yarn, Stitch Markers, Row Counter, Tapestry Needles, Beginner Pattern Book"),
    ("Watercolor Painting Kit", "Various", "Professional watercolor set with paints, brushes, paper, and technique guide.", "Art, Painting, Watercolor, Creative",
     "24 Watercolor Paints, 8 Brushes, Watercolor Paper Pad, Mixing Palette, Masking Fluid, Technique Instruction Book"),
    ("Electronics Learning Kit", "Various", "Breadboard kit with components and project guide for learning basic electronics.", "STEM, Electronics, Coding, Education",
     "Breadboard, 200+ Components (LEDs, resistors, capacitors, transistors), 9V Battery, Wire Kit, 15 Project Cards"),
    ("Nature Photography Kit", "Various", "Macro lens attachments, tripod, and field guide for nature photography.", "Photography, Nature, Outdoor, Creative",
     "Clip-On Macro Lens Set, Flexible Mini Tripod, Nature Photography Guide, Cleaning Kit, Carrying Pouch"),
    ("Pottery Wheel Time (2 hours)", "Various", "Reserve 2 hours on the library's pottery wheel. Includes clay and glazes.", "Makerspace, Pottery, Ceramics, Art",
     "2 Hours Pottery Wheel Access, 5 lbs Stoneware Clay, Glaze Selection, Basic Tools, Kiln Firing (2 pieces)"),
]

# ---------------------------------------------------------------------------
# LARGE PRINT DATA
# ---------------------------------------------------------------------------
LARGE_PRINT_DATA = [
    ("Where the Crawdads Sing", "Delia Owens", "9780593105771", "Random House Large Print", 2018, "A young woman in the North Carolina marshes becomes a murder suspect.", "Mystery, Literary Fiction, Nature", 560, "813.6", "F OWE LP"),
    ("Lessons in Chemistry", "Bonnie Garmus", "9780593468807", "Random House Large Print", 2022, "A 1960s chemist turned cooking show host challenges the status quo.", "Historical Fiction, Feminism, Science", 528, "813.6", "F GAR LP"),
    ("The Thursday Murder Club", "Richard Osman", "9780593296226", "Penguin Large Print", 2020, "Four retirees meet weekly to investigate unsolved crimes.", "Mystery, Humor, Cozy Mystery", 496, "823.92", "F OSM LP"),
    ("A Man Called Ove", "Fredrik Backman", "9781594139826", "Washington Square Press Large Print", 2014, "A curmudgeon's world is rocked when a boisterous family moves next door.", "Fiction, Humor, Heartwarming", 400, "839.738", "F BAC LP"),
    ("Becoming", "Michelle Obama", "9780525633761", "Crown Large Print", 2018, "The memoir of the former First Lady of the United States.", "Memoir, Politics, Women, African American", 528, "973.932", "B OBA LP"),
    ("The Midnight Library", "Matt Haig", "9780593348970", "Penguin Large Print", 2020, "A woman discovers a library between life and death where she can try alternate lives.", "Fiction, Fantasy, Philosophy", 480, "823.92", "F HAI LP"),
    ("All the Light We Cannot See", "Anthony Doerr", "9781501173264", "Scribner Large Print", 2014, "A blind French girl and a German boy in occupied France during World War II.", "Historical Fiction, World War II", 640, "813.54", "F DOE LP"),
    ("Educated", "Tara Westover", "9780399590528", "Random House Large Print", 2018, "A woman escapes a survivalist family to earn a PhD from Cambridge.", "Memoir, Education, Family", 480, "370.92", "B WES LP"),
    ("The Great Alone", "Kristin Hannah", "9781250213426", "St. Martin's Large Print", 2018, "A family moves to Alaska seeking a fresh start in the wilderness.", "Fiction, Alaska, Family", 560, "813.6", "F HAN LP"),
    ("Circe", "Madeline Miller", "9780316556347", "Little Brown Large Print", 2018, "The story of the witch Circe from Greek mythology.", "Fiction, Mythology, Fantasy", 480, "813.6", "F MIL LP"),
    ("Normal People", "Sally Rooney", "9781984822192", "Random House Large Print", 2019, "Two Irish teenagers forge a deep connection over several years.", "Literary Fiction, Ireland, Romance", 384, "823.92", "F ROO LP"),
    ("Atomic Habits", "James Clear", "9780735211308", "Avery Large Print", 2018, "Practical strategies for building good habits and breaking bad ones.", "Self-Help, Psychology, Habits", 400, "158.1", "158.1 CLE LP"),
    ("Born a Crime", "Trevor Noah", "9780399588198", "One World Large Print", 2016, "Stories from a South African childhood during apartheid.", "Memoir, South Africa, Humor", 384, "791.4502", "B NOA LP"),
    ("Project Hail Mary", "Andy Weir", "9780593135242", "Ballantine Large Print", 2021, "A lone astronaut must save Earth while piecing together lost memories.", "Science Fiction, Space, Adventure", 576, "813.6", "F WEI LP"),
    ("The Invisible Life of Addie LaRue", "V.E. Schwab", "9781250781864", "Tor Large Print", 2020, "A woman cursed to be forgotten lives for three hundred years.", "Fantasy, Historical Fiction, Romance", 544, "813.6", "F SCH LP"),
    ("A Gentleman in Moscow", "Amor Towles", "9780735214255", "Penguin Large Print", 2016, "A Russian count under house arrest lives decades in a luxury hotel.", "Historical Fiction, Russia, Elegance", 528, "813.6", "F TOW LP"),
    ("Klara and the Sun", "Kazuo Ishiguro", "9780593311875", "Knopf Large Print", 2021, "An Artificial Friend observes the world and ponders the nature of love.", "Literary Fiction, Science Fiction, AI", 384, "823.914", "F ISH LP"),
    ("The Vanishing Half", "Brit Bennett", "9780593187074", "Riverhead Large Print", 2020, "Twin sisters choose different racial identities with generational consequences.", "Literary Fiction, Race, Identity", 448, "813.6", "F BEN LP"),
    ("Hamnet", "Maggie O'Farrell", "9780593230572", "Knopf Large Print", 2020, "A reimagining of Shakespeare's son exploring grief and the power of art.", "Historical Fiction, Shakespeare, Grief", 400, "823.914", "F OFA LP"),
    ("The House in the Cerulean Sea", "TJ Klune", "9781250217363", "Tor Large Print", 2020, "A caseworker discovers magic and love at a magical orphanage.", "Fantasy, LGBTQ+, Found Family", 480, "813.6", "F KLU LP"),
    ("Pachinko", "Min Jin Lee", "9781538744741", "Grand Central Large Print", 2017, "Four generations of a Korean family navigate identity in Japan.", "Historical Fiction, Korea, Japan", 560, "813.6", "F LEE LP"),
    ("Sapiens", "Yuval Noah Harari", "9780062316141", "Harper Large Print", 2015, "A sweeping history of humankind from the Stone Age to today.", "History, Anthropology, Science", 576, "909", "909 HAR LP"),
    ("The Body Keeps the Score", "Bessel van der Kolk", "9780143127758", "Penguin Large Print", 2014, "How trauma reshapes the body and brain, and innovative treatments.", "Psychology, Trauma, Health", 464, "616.8521", "616.85 VAN LP"),
    ("Braiding Sweetgrass", "Robin Wall Kimmerer", "9781571313560", "Milkweed Large Print", 2013, "Indigenous wisdom and scientific knowledge about the natural world.", "Nature, Indigenous Knowledge, Science", 448, "581.6", "581.6 KIM LP"),
    ("Demon Copperhead", "Barbara Kingsolver", "9780063251960", "Harper Large Print", 2022, "A boy in Appalachia navigates foster care and the opioid crisis.", "Literary Fiction, Appalachia, Social Issues", 608, "813.54", "F KIN LP"),
]


# ---------------------------------------------------------------------------
# INSERT SQL
# ---------------------------------------------------------------------------
INSERT_SQL = text("""
    INSERT INTO catalog_items (
        title, author, item_type, status, isbn, publisher, publication_year,
        description, subjects, page_count, dewey_decimal, location, barcode,
        cataloging_status, share_count, sensitivity_level, total_checkouts,
        is_large_print, series_name, series_number,
        director, actors, runtime_minutes, media_format, content_rating,
        disc_count, studio,
        artist, track_count, music_genre,
        platform, player_count, game_genre,
        call_number, brand, model_number, dimensions, material, kit_contents,
        cover_url, created_at, updated_at
    ) VALUES (
        :title, :author, :item_type, :status, :isbn, :publisher, :publication_year,
        :description, :subjects, :page_count, :dewey_decimal, :location, :barcode,
        :cataloging_status, :share_count, :sensitivity_level, :total_checkouts,
        :is_large_print, :series_name, :series_number,
        :director, :actors, :runtime_minutes, :media_format, :content_rating,
        :disc_count, :studio,
        :artist, :track_count, :music_genre,
        :platform, :player_count, :game_genre,
        :call_number, :brand, :model_number, :dimensions, :material, :kit_contents,
        :cover_url, :created_at, :updated_at
    )
""")


# ---------------------------------------------------------------------------
# ITEM BUILDERS
# ---------------------------------------------------------------------------

def build_book_params(title, author, description, idx, genre_subjects, dewey_prefix=None, is_fiction=True):
    """Build params dict for a book item."""
    isbn = make_isbn()
    year = weighted_year()
    page_count = random.randint(150, 800)
    publisher = random.choice(PUBLISHERS)
    created = random_created_at()

    if is_fiction:
        last_name = author.split()[-1].upper()[:3]
        call_number = f"F {last_name}"
        dewey = None
    else:
        if dewey_prefix:
            dewey = f"{dewey_prefix}.{random.randint(1, 99)}"
        else:
            dewey = f"{random.randint(100, 999)}.{random.randint(1, 99)}"
        last_name = author.split()[-1].upper()[:3]
        call_number = f"{dewey.split('.')[0]} {last_name}"

    return {
        "title": title, "author": author, "item_type": "book",
        "status": assign_status(idx), "isbn": isbn, "publisher": publisher,
        "publication_year": year, "description": description,
        "subjects": genre_subjects, "page_count": page_count,
        "dewey_decimal": dewey, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 45),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": call_number,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg",
        "created_at": created, "updated_at": created,
    }


def build_dvd_params(title, director, description, rating, runtime, subjects, idx):
    """Build params dict for a DVD item."""
    year = weighted_year()
    fmt = random.choice(["dvd", "bluray"])
    studio = random.choice(DVD_STUDIOS)
    created = random_created_at()
    return {
        "title": title, "author": None, "item_type": "dvd",
        "status": assign_status(idx), "isbn": None, "publisher": None,
        "publication_year": year, "description": description,
        "subjects": f"Films, {subjects}", "page_count": None,
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 30),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": director, "actors": None, "runtime_minutes": runtime,
        "media_format": fmt, "content_rating": rating, "disc_count": random.choice([1, 1, 1, 2]),
        "studio": studio, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": None,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": None, "created_at": created, "updated_at": created,
    }


def build_audiobook_params(title, author, description, idx):
    """Build params dict for an audiobook item."""
    isbn = make_isbn()
    year = weighted_year()
    publisher = random.choice(PUBLISHERS)
    created = random_created_at()
    return {
        "title": title, "author": author, "item_type": "audiobook",
        "status": assign_status(idx), "isbn": isbn, "publisher": publisher,
        "publication_year": year, "description": f"Audiobook edition. {description}",
        "subjects": "Audiobook, Fiction", "page_count": None,
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 25),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": None,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg",
        "created_at": created, "updated_at": created,
    }


def build_cd_params(title, artist, track_count, genre, description, idx):
    """Build params dict for a CD item."""
    year = weighted_year()
    fmt = random.choice(["cd", "cd", "cd", "vinyl_lp"])
    created = random_created_at()
    return {
        "title": title, "author": None, "item_type": "cd",
        "status": assign_status(idx), "isbn": None, "publisher": None,
        "publication_year": year, "description": description,
        "subjects": f"Music, {genre}", "page_count": None,
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 20),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": fmt, "content_rating": None, "disc_count": None,
        "studio": None, "artist": artist, "track_count": track_count,
        "music_genre": genre, "platform": None, "player_count": None,
        "game_genre": None, "call_number": None,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": None, "created_at": created, "updated_at": created,
    }


def build_magazine_params(title, publisher, subjects, idx, issue_num):
    """Build params dict for a magazine item."""
    year = random.choice([2024, 2025, 2025, 2026, 2026])
    month = random.choice(["January", "February", "March", "April", "May", "June",
                           "July", "August", "September", "October", "November", "December"])
    full_title = f"{title} - {month} {year}"
    created = random_created_at()
    return {
        "title": full_title, "author": None, "item_type": "magazine",
        "status": assign_status(idx), "isbn": None, "publisher": publisher,
        "publication_year": year,
        "description": f"{month} {year} issue of {title}.",
        "subjects": subjects, "page_count": random.randint(60, 200),
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 10),
        "is_large_print": False, "series_name": title, "series_number": f"Issue {issue_num}",
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": None,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": None, "created_at": created, "updated_at": created,
    }


# Default developer/designer for games based on platform or title
GAME_AUTHORS = {
    "Nintendo Switch": "Nintendo",
    "Nintendo Wii": "Nintendo",
    "PlayStation 5": None,
    "Multiple Platforms": None,
}

GAME_TITLE_AUTHORS = {
    "Settlers of Catan": "Klaus Teuber",
    "Ticket to Ride": "Alan R. Moon",
    "Wingspan": "Elizabeth Hargrave",
    "Pandemic": "Matt Leacock",
    "Codenames": "Vlaada Chvatil",
    "Azul": "Michael Kiesling",
    "Splendor": "Marc Andre",
    "Carcassonne": "Klaus-Jurgen Wrede",
    "7 Wonders": "Antoine Bauza",
    "Dixit": "Jean-Louis Roubira",
    "Scrabble": "Hasbro",
    "Chess Set (Tournament Quality)": None,
    "Dominion": "Donald X. Vaccarino",
    "Betrayal at House on the Hill": "Bruce Glassco",
    "Clue": "Hasbro",
    "Risk": "Hasbro",
    "Monopoly": "Hasbro",
    "Trivial Pursuit": "Hasbro",
    "Exploding Kittens": "Elan Lee",
    "Jenga": "Hasbro",
    "Connect Four": "Hasbro",
    "Guess Who?": "Hasbro",
    "Sorry!": "Hasbro",
    "Battleship": "Hasbro",
    "Candy Land": "Hasbro",
    "Uno": "Mattel",
    "Cranium": "Hasbro",
    "The Game of Life": "Hasbro",
    "Pictionary": "Mattel",
    "Boggle": "Hasbro",
    "Zelda: Breath of the Wild": "Nintendo",
    "The Legend of Zelda: Tears of the Kingdom": "Nintendo",
    "The Legend of Zelda: Breath of the Wild": "Nintendo",
    "Mario Kart 8 Deluxe": "Nintendo",
    "Animal Crossing: New Horizons": "Nintendo",
    "Stardew Valley": "ConcernedApe",
    "Overcooked! 2": "Ghost Town Games",
    "It Takes Two": "Hazelight Studios",
    "Minecraft": "Mojang Studios",
    "Fortnite": "Epic Games",
    "Among Us": "Innersloth",
    "Just Dance 2024": "Ubisoft",
    "Roblox": "Roblox Corporation",
    "Pokemon Scarlet and Violet": "Game Freak",
    "Super Smash Bros. Ultimate": "Nintendo",
    "Splatoon 3": "Nintendo",
    "Ring Fit Adventure": "Nintendo",
    "Brain Age: Nintendo Switch": "Nintendo",
    "Nintendo Switch Sports": "Nintendo",
    "Wii Sports Resort": "Nintendo",
    "Rock Band 4": "Harmonix",
    "Dance Dance Revolution": "Konami",
    "The Last of Us Part II": "Naughty Dog",
    "Baldur's Gate 3": "Larian Studios",
    "Elden Ring": "FromSoftware",
}


def build_game_params(title, platform, player_count, game_genre, description, idx):
    """Build params dict for a game item."""
    year = weighted_year()
    created = random_created_at()
    # Derive author from title-specific map, then platform default
    author = GAME_TITLE_AUTHORS.get(title) or GAME_AUTHORS.get(platform)
    return {
        "title": title, "author": author, "item_type": "game",
        "status": assign_status(idx), "isbn": None, "publisher": None,
        "publication_year": year, "description": description,
        "subjects": f"Games, {game_genre}", "page_count": None,
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 15),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": platform, "player_count": player_count,
        "game_genre": game_genre, "call_number": None,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": None, "created_at": created, "updated_at": created,
    }


def build_equipment_params(title, item_type, brand, model_number, description, subjects, dimensions, material, kit_contents, idx):
    """Build params dict for an equipment or kit item."""
    created = random_created_at()
    return {
        "title": title, "author": None, "item_type": item_type,
        "status": assign_status(idx), "isbn": None, "publisher": None,
        "publication_year": None, "description": description,
        "subjects": subjects, "page_count": None,
        "dewey_decimal": None, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 20),
        "is_large_print": False, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": None,
        "brand": brand, "model_number": model_number, "dimensions": dimensions,
        "material": material, "kit_contents": kit_contents,
        "cover_url": None, "created_at": created, "updated_at": created,
    }


def build_large_print_params(title, author, isbn, publisher, year, description, subjects, page_count, dewey, call_number, idx):
    """Build params dict for a large print book."""
    created = random_created_at()
    return {
        "title": f"{title} (Large Print)", "author": author, "item_type": "book",
        "status": assign_status(idx), "isbn": isbn, "publisher": publisher,
        "publication_year": year, "description": f"Large print edition. {description}",
        "subjects": f"{subjects}, Large Print", "page_count": page_count,
        "dewey_decimal": dewey, "location": random.choice(BRANCHES),
        "barcode": f"L30-ENR-{idx:05d}",
        "cataloging_status": "cataloged", "share_count": 0,
        "sensitivity_level": "public", "total_checkouts": random.randint(0, 15),
        "is_large_print": True, "series_name": None, "series_number": None,
        "director": None, "actors": None, "runtime_minutes": None,
        "media_format": None, "content_rating": None, "disc_count": None,
        "studio": None, "artist": None, "track_count": None,
        "music_genre": None, "platform": None, "player_count": None,
        "game_genre": None, "call_number": call_number,
        "brand": None, "model_number": None, "dimensions": None,
        "material": None, "kit_contents": None,
        "cover_url": f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg" if isbn else None,
        "created_at": created, "updated_at": created,
    }


# ---------------------------------------------------------------------------
# MAIN
# ---------------------------------------------------------------------------

async def main():
    engine = create_async_engine(os.environ["DATABASE_URL"], echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Check current count
        r = await session.execute(text("SELECT COUNT(*) FROM catalog_items"))
        count = r.scalar()
        if count >= 2000:
            print(f"Catalog already has {count} items (>= 2000), skipping enrichment.")
            await engine.dispose()
            return

        print(f"Current catalog: {count} items. Generating ~2,000 enrichment items...")
        print("=" * 60)

        all_params = []
        idx = 10000  # Start high to avoid barcode conflicts

        # --- BOOKS: Literary Fiction (~200) ---
        random.shuffle(LITERARY_FICTION)
        seen_titles = set()
        lit_fic_items = []
        for title, author, desc in LITERARY_FICTION:
            if title not in seen_titles:
                seen_titles.add(title)
                lit_fic_items.append((title, author, desc))
        for title, author, desc in lit_fic_items[:200]:
            all_params.append(build_book_params(title, author, desc, idx, "Literary Fiction, Contemporary", is_fiction=True))
            idx += 1
        print(f"  Literary Fiction: {min(len(lit_fic_items), 200)} items")

        # --- BOOKS: Mystery/Thriller (~150) ---
        random.shuffle(MYSTERY_THRILLER)
        seen_titles = set()
        myst_items = []
        for title, author, desc in MYSTERY_THRILLER:
            if title not in seen_titles:
                seen_titles.add(title)
                myst_items.append((title, author, desc))
        for title, author, desc in myst_items[:150]:
            all_params.append(build_book_params(title, author, desc, idx, "Mystery, Thriller, Suspense", is_fiction=True))
            idx += 1
        print(f"  Mystery/Thriller: {min(len(myst_items), 150)} items")

        # --- BOOKS: Sci-Fi/Fantasy (~150) ---
        random.shuffle(SCIFI_FANTASY)
        seen_titles = set()
        sf_items = []
        for title, author, desc in SCIFI_FANTASY:
            if title not in seen_titles:
                seen_titles.add(title)
                sf_items.append((title, author, desc))
        for title, author, desc in sf_items[:150]:
            all_params.append(build_book_params(title, author, desc, idx, "Science Fiction, Fantasy", is_fiction=True))
            idx += 1
        print(f"  Science Fiction/Fantasy: {min(len(sf_items), 150)} items")

        # --- BOOKS: Romance (~100) ---
        random.shuffle(ROMANCE)
        seen_titles = set()
        rom_items = []
        for title, author, desc in ROMANCE:
            if title not in seen_titles:
                seen_titles.add(title)
                rom_items.append((title, author, desc))
        for title, author, desc in rom_items[:100]:
            all_params.append(build_book_params(title, author, desc, idx, "Romance, Contemporary", is_fiction=True))
            idx += 1
        print(f"  Romance: {min(len(rom_items), 100)} items")

        # --- BOOKS: Children's/Middle Grade (~150) ---
        random.shuffle(CHILDREN_MIDDLE_GRADE)
        seen_titles = set()
        child_items = []
        for title, author, desc in CHILDREN_MIDDLE_GRADE:
            if title not in seen_titles:
                seen_titles.add(title)
                child_items.append((title, author, desc))
        for title, author, desc in child_items[:150]:
            p = build_book_params(title, author, desc, idx, "Children's, Middle Grade", is_fiction=True)
            last_name = author.split()[-1].upper()[:3]
            p["call_number"] = f"J {last_name}"
            idx += 1
            all_params.append(p)
        print(f"  Children's/Middle Grade: {min(len(child_items), 150)} items")

        # --- BOOKS: Young Adult (~100) ---
        random.shuffle(YOUNG_ADULT)
        seen_titles = set()
        ya_items = []
        for title, author, desc in YOUNG_ADULT:
            if title not in seen_titles:
                seen_titles.add(title)
                ya_items.append((title, author, desc))
        for title, author, desc in ya_items[:100]:
            p = build_book_params(title, author, desc, idx, "Young Adult, Teen", is_fiction=True)
            last_name = author.split()[-1].upper()[:3]
            p["call_number"] = f"YA {last_name}"
            idx += 1
            all_params.append(p)
        print(f"  Young Adult: {min(len(ya_items), 100)} items")

        # --- BOOKS: Non-Fiction History (~25) ---
        for title, author, desc in NONFICTION_HISTORY[:25]:
            all_params.append(build_book_params(title, author, desc, idx, "History, Non-Fiction", dewey_prefix="900", is_fiction=False))
            idx += 1
        print(f"  Non-Fiction History: {min(len(NONFICTION_HISTORY), 25)} items")

        # --- BOOKS: Non-Fiction Science (~25) ---
        for title, author, desc in NONFICTION_SCIENCE[:25]:
            all_params.append(build_book_params(title, author, desc, idx, "Science, Non-Fiction", dewey_prefix="500", is_fiction=False))
            idx += 1
        print(f"  Non-Fiction Science: {min(len(NONFICTION_SCIENCE), 25)} items")

        # --- BOOKS: Non-Fiction Biography (~25) ---
        for title, author, desc in NONFICTION_BIOGRAPHY[:25]:
            p = build_book_params(title, author, desc, idx, "Biography, Memoir, Non-Fiction", dewey_prefix="920", is_fiction=False)
            last_name = author.split()[-1].upper()[:3]
            p["call_number"] = f"B {last_name}"
            idx += 1
            all_params.append(p)
        print(f"  Non-Fiction Biography: {min(len(NONFICTION_BIOGRAPHY), 25)} items")

        # --- BOOKS: Non-Fiction Self-Help (~25) ---
        for title, author, desc in NONFICTION_SELFHELP[:25]:
            all_params.append(build_book_params(title, author, desc, idx, "Self-Help, Psychology, Non-Fiction", dewey_prefix="158", is_fiction=False))
            idx += 1
        print(f"  Non-Fiction Self-Help: {min(len(NONFICTION_SELFHELP), 25)} items")

        # --- BOOKS: Non-Fiction Cooking (~25) ---
        for title, author, desc in NONFICTION_COOKING[:25]:
            all_params.append(build_book_params(title, author, desc, idx, "Cooking, Food, Non-Fiction", dewey_prefix="641", is_fiction=False))
            idx += 1
        print(f"  Non-Fiction Cooking: {min(len(NONFICTION_COOKING), 25)} items")

        total_books = len(all_params)
        print(f"\n  Total books: {total_books}")

        # --- DVDs (~50 from data) ---
        dvd_count = 0
        for title, director, desc, rating, runtime, subjects in DVD_DATA[:50]:
            all_params.append(build_dvd_params(title, director, desc, rating, runtime, subjects, idx))
            idx += 1
            dvd_count += 1
        print(f"  DVDs: {dvd_count} items")

        # --- Audiobooks (~50 from data) ---
        ab_count = 0
        for title, author, desc in AUDIOBOOK_DATA[:50]:
            all_params.append(build_audiobook_params(title, author, desc, idx))
            idx += 1
            ab_count += 1
        print(f"  Audiobooks: {ab_count} items")

        # --- CDs (~50 from data) ---
        cd_count = 0
        for title, artist, track_count, genre, desc in CD_DATA[:50]:
            all_params.append(build_cd_params(title, artist, track_count, genre, desc, idx))
            idx += 1
            cd_count += 1
        print(f"  CDs: {cd_count} items")

        # --- Magazines (~100) - 5 issues each for 20 titles ---
        mag_count = 0
        issue_num = 1
        for mag_title, mag_pub, mag_subjects in MAGAZINE_TITLES:
            for i in range(5):
                all_params.append(build_magazine_params(mag_title, mag_pub, mag_subjects, idx, issue_num))
                idx += 1
                issue_num += 1
                mag_count += 1
        print(f"  Magazines: {mag_count} items")

        # --- Games (~50) ---
        game_count = 0
        for title, platform, player_count, game_genre, desc in GAME_DATA[:50]:
            all_params.append(build_game_params(title, platform, player_count, game_genre, desc, idx))
            idx += 1
            game_count += 1
        print(f"  Games: {game_count} items")

        # --- Equipment (~20) ---
        equip_count = 0
        for title, item_type, brand, model, desc, subjects, dims, material, kit_contents in EQUIPMENT_DATA[:20]:
            all_params.append(build_equipment_params(title, item_type, brand, model, desc, subjects, dims, material, kit_contents, idx))
            idx += 1
            equip_count += 1
        print(f"  Equipment: {equip_count} items")

        # --- Kits (~20) ---
        kit_count = 0
        for kit_title, kit_brand, kit_desc, kit_subjects, kit_contents in KIT_DATA[:20]:
            all_params.append(build_equipment_params(kit_title, "kit", kit_brand, None, kit_desc, kit_subjects, None, None, kit_contents, idx))
            idx += 1
            kit_count += 1
        print(f"  Kits: {kit_count} items")

        # --- Large Print (~25) ---
        lp_count = 0
        for title, author, isbn, publisher, year, desc, subjects, page_count, dewey, call_number in LARGE_PRINT_DATA[:25]:
            all_params.append(build_large_print_params(title, author, isbn, publisher, year, desc, subjects, page_count, dewey, call_number, idx))
            idx += 1
            lp_count += 1
        print(f"  Large Print: {lp_count} items")

        # --- SUPPLEMENTAL GENERATION ---
        # Fill remaining gap to reach ~2000 total items with procedurally generated books
        target_enrichment = 2000 - count  # count = existing items
        shortfall = target_enrichment - len(all_params)
        if shortfall > 0:
            print(f"\n  Generating {shortfall} supplemental items to reach ~2,000 total...")
            supp_count = 0
            supp_first_names = [
                "James", "Maria", "Robert", "Patricia", "Michael", "Jennifer", "William", "Linda",
                "David", "Elizabeth", "Richard", "Barbara", "Joseph", "Susan", "Thomas", "Jessica",
                "Charles", "Sarah", "Daniel", "Karen", "Matthew", "Lisa", "Anthony", "Nancy",
                "Mark", "Betty", "Donald", "Margaret", "Steven", "Sandra", "Paul", "Ashley",
                "Andrew", "Dorothy", "Joshua", "Kimberly", "Kenneth", "Emily", "Kevin", "Donna",
                "Brian", "Michelle", "George", "Carol", "Timothy", "Amanda", "Ronald", "Melissa",
                "Edward", "Deborah", "Jason", "Stephanie", "Jeffrey", "Rebecca", "Ryan", "Sharon",
                "Jacob", "Laura", "Gary", "Cynthia", "Nicholas", "Kathleen", "Eric", "Amy",
                "Jonathan", "Angela", "Stephen", "Shirley", "Larry", "Anna", "Justin", "Brenda",
                "Scott", "Pamela", "Brandon", "Emma", "Benjamin", "Nicole", "Samuel", "Helen",
                "Raj", "Priya", "Wei", "Lin", "Omar", "Fatima", "Hiroshi", "Yuki",
                "Carlos", "Sofia", "Ahmed", "Amira", "Kwame", "Ama", "Andrei", "Natasha",
                "Sven", "Ingrid", "Luca", "Giulia", "Kenji", "Sakura", "Jamal", "Aisha",
            ]
            supp_last_names = [
                "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
                "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson",
                "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson",
                "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker",
                "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill",
                "Flores", "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell",
                "Mitchell", "Carter", "Roberts", "Gomez", "Phillips", "Evans", "Turner", "Diaz",
                "Parker", "Cruz", "Edwards", "Collins", "Reyes", "Stewart", "Morris", "Morales",
                "Patel", "Chen", "Kim", "Okafor", "Tanaka", "Ahmed", "Johansson", "Petrov",
                "Muller", "Rossi", "Nakamura", "Singh", "Ali", "Suzuki", "Ivanov", "Costa",
                "Fontaine", "Larsson", "Yamamoto", "Kowalski", "Fernandez", "Schmidt", "Eriksson",
            ]
            supp_title_patterns = {
                "Literary Fiction": [
                    "The {adj} {noun}", "A Season of {noun}s", "The Last {noun}",
                    "{noun} and {noun}", "The {noun} Keeper", "Before the {noun} Falls",
                    "All the {adj} {noun}s", "The Weight of {noun}s", "When {noun}s Sing",
                    "The Color of {noun}s", "Between Two {noun}s", "After the {noun}",
                    "The {adj} Garden", "Under a {adj} Sky", "The House of {noun}s",
                    "A Thousand {adj} {noun}s", "The {noun} Collector", "Letters from {noun}",
                    "The {adj} Shore", "Where {noun}s Begin", "The Map of {adj} Things",
                ],
                "Mystery, Thriller, Suspense": [
                    "The {adj} Witness", "Dead {noun}", "The {noun} Protocol",
                    "Shadows of {noun}", "The Last {noun}", "Blood and {noun}s",
                    "The {adj} Hour", "Dark {noun}", "The Silent {noun}",
                    "Before She {verb}s", "The {noun} Conspiracy", "Without a {noun}",
                    "The {adj} Deception", "Deadly {noun}", "The Missing {noun}",
                    "The {noun} Files", "Cold {noun}", "The {adj} Betrayal",
                ],
                "Science Fiction, Fantasy": [
                    "The {adj} Empire", "Stars of {noun}", "The {noun} Gate",
                    "Beyond the {adj} Void", "Chronicles of {noun}", "The {adj} World",
                    "Echoes of {noun}", "The Last {noun} Standing", "The {adj} Prophecy",
                    "Realm of {adj} {noun}s", "The {noun} Wars", "A {adj} Dawn",
                    "The Shattered {noun}", "Children of the {adj} {noun}",
                    "The {noun} Engine", "Daughters of {noun}", "The {adj} Forge",
                ],
                "Children's, Middle Grade": [
                    "The Secret {noun}", "Adventures of {noun}", "The {adj} Tree House",
                    "Mystery at {noun} Creek", "{noun} and the Magic {noun}",
                    "The Brave Little {noun}", "Captain {noun}'s Quest", "The {adj} Classroom",
                    "The {noun} Detectives", "Journey to {noun} Island", "The Enchanted {noun}",
                    "The {adj} Secret", "Diary of a {adj} Kid", "The {noun} Club",
                ],
                "Young Adult, Teen": [
                    "The {adj} Truth", "We Are All {noun}s", "The Art of Being {adj}",
                    "This {adj} Night", "The {noun} Between Us", "After Everything {verb}s",
                    "The {adj} Side of Forever", "Unbreakable {noun}", "Not Your {adj} {noun}",
                    "The Summer of {adj} Things", "All the {adj} Places", "Dear {noun}",
                ],
                "Romance, Contemporary": [
                    "The {noun} Next Door", "Love in {adj} Places", "The {adj} Match",
                    "Second Chance at {noun}", "Falling for the {noun}", "The {adj} Wedding",
                    "How to {verb} a {noun}", "The Bookshop on {noun} Lane",
                    "One {adj} Summer", "The {adj} Arrangement", "Love and {noun}s",
                    "The {noun} Proposal", "A Perfect {noun}", "The Way You {verb}",
                ],
            }
            supp_nouns = [
                "River", "Mountain", "Star", "Moon", "Ocean", "Wind", "Rain", "Fire",
                "Shadow", "Light", "Stone", "Glass", "Silver", "Gold", "Iron", "Ivory",
                "Bone", "Rose", "Lily", "Owl", "Fox", "Crow", "Wolf", "Dove",
                "Clock", "Mirror", "Bridge", "Tower", "Garden", "Forest", "Storm", "Dawn",
                "Dusk", "Thread", "Key", "Crown", "Throne", "Shield", "Sword", "Arrow",
                "Compass", "Lantern", "Harbor", "Whisper", "Echo", "Dream", "Memory", "Silence",
                "Truth", "Song", "Dance", "Ink", "Paper", "Candle", "Bell", "Path",
            ]
            supp_adjs = [
                "Silent", "Hidden", "Lost", "Broken", "Golden", "Dark", "Bright", "Wild",
                "Forgotten", "Ancient", "Secret", "Stolen", "Distant", "Midnight", "Final",
                "Crimson", "Amber", "Emerald", "Sapphire", "Winter", "Summer", "Autumn",
                "Fading", "Endless", "Burning", "Frozen", "Hollow", "Wicked", "Gentle",
                "Fearless", "Restless", "Vanishing", "Impossible", "Unspoken", "Winding",
                "Painted", "Shattered", "Twisted", "Tangled", "Wandering", "Starlit",
            ]
            supp_verbs = ["Fall", "Run", "Speak", "Dream", "Fly", "Break", "Return", "Sing", "Walk", "Love", "Forget", "Remember"]
            supp_descriptions = {
                "Literary Fiction": [
                    "A deeply moving story about family, memory, and the ties that bind us across generations.",
                    "An intimate portrait of a community transformed by secrets long buried and truths finally unearthed.",
                    "A lyrical novel exploring the intersection of love, loss, and the landscapes that shape who we become.",
                    "A richly layered narrative about identity, belonging, and the courage to start over.",
                    "A compelling story of two lives intertwined by chance, separated by choice, and reunited by fate.",
                    "An unforgettable tale of resilience, hope, and the quiet revolutions that change everything.",
                    "A sweeping story of love and ambition set against a backdrop of cultural upheaval.",
                    "A tender exploration of grief, healing, and the unexpected gifts of ordinary life.",
                ],
                "Mystery, Thriller, Suspense": [
                    "A gripping thriller about a cold case reopened when new evidence threatens to expose a devastating truth.",
                    "A pulse-pounding mystery where nothing is as it seems and everyone has something to hide.",
                    "A detective races against time to uncover a killer whose pattern reveals a chilling obsession.",
                    "A psychological thriller that will keep you guessing until the final shocking twist.",
                    "A woman discovers her neighbor's dark secret and must decide whom to trust before it is too late.",
                    "A journalist investigating a decades-old disappearance uncovers connections to a present-day conspiracy.",
                    "A locked-room mystery set in a remote location where every suspect has a motive.",
                    "An ex-cop haunted by a past case is drawn back in when the killer strikes again.",
                ],
                "Science Fiction, Fantasy": [
                    "In a world where magic comes at a terrible price, one warrior must choose between power and humanity.",
                    "A generation ship hurtling toward a distant star faces a crisis that tests every assumption about survival.",
                    "An AI awakening to consciousness must navigate a universe that fears what it might become.",
                    "A young mage discovers an ancient power that could save her world or destroy it entirely.",
                    "Two civilizations on the brink of war find their fates bound by a technology neither fully understands.",
                    "A time traveler trapped in a loop must unravel a paradox before reality collapses.",
                    "On a planet of perpetual twilight, a rebellion sparks against an empire that controls the light.",
                    "A space archaeologist uncovers an alien artifact that rewrites the history of the galaxy.",
                ],
                "Children's, Middle Grade": [
                    "A spirited young adventurer discovers a hidden world right in their own backyard.",
                    "When a mysterious new student arrives at school, everything changes for a group of unlikely friends.",
                    "A brave kid must solve a series of puzzles to save their town from an ancient enchantment.",
                    "A heartwarming story about friendship, courage, and finding your voice when it matters most.",
                    "Three siblings embark on a summer adventure that leads them to a magical discovery.",
                    "A young inventor builds a machine that accidentally brings imaginary friends to life.",
                ],
                "Young Adult, Teen": [
                    "A teen navigating high school and identity discovers a talent that could change everything.",
                    "Two rivals are forced to work together on a project and discover they have more in common than they thought.",
                    "A coming-of-age story about finding yourself in a world that wants you to be someone else.",
                    "A group of teens uncovers a conspiracy at their school that goes all the way to the top.",
                    "A young artist uses their creativity to fight back against injustice in their community.",
                    "First love, first loss, and first steps toward becoming who you are meant to be.",
                ],
                "Romance, Contemporary": [
                    "Two people who could not be more different are thrown together by circumstances and discover an undeniable connection.",
                    "A chance encounter at a bookstore leads to a summer romance neither expected.",
                    "Forced proximity and a shared deadline turn rivals into something much more complicated.",
                    "A second-chance romance proves that some love stories deserve a better ending.",
                    "A fake dating arrangement between friends becomes all too real when feelings get in the way.",
                    "A small-town baker and a big-city executive discover that opposites really do attract.",
                ],
            }

            genre_cycle = [
                ("Literary Fiction", "Literary Fiction, Contemporary", None, True),
                ("Mystery, Thriller, Suspense", "Mystery, Thriller, Suspense", None, True),
                ("Science Fiction, Fantasy", "Science Fiction, Fantasy", None, True),
                ("Children's, Middle Grade", "Children's, Middle Grade", None, True),
                ("Young Adult, Teen", "Young Adult, Teen", None, True),
                ("Romance, Contemporary", "Romance, Contemporary", None, True),
                ("Literary Fiction", "Literary Fiction, Contemporary", None, True),
                ("Mystery, Thriller, Suspense", "Mystery, Thriller, Suspense", None, True),
                ("Science Fiction, Fantasy", "Science Fiction, Fantasy", None, True),
                ("Literary Fiction", "Literary Fiction, Contemporary", None, True),
            ]
            supp_used_titles = set()
            gi = 0
            while supp_count < shortfall:
                genre_key, subjects, dewey_prefix, is_fiction = genre_cycle[gi % len(genre_cycle)]
                gi += 1
                # Generate title
                pattern = random.choice(supp_title_patterns[genre_key])
                title = pattern.format(
                    adj=random.choice(supp_adjs),
                    noun=random.choice(supp_nouns),
                    verb=random.choice(supp_verbs),
                )
                if title in supp_used_titles:
                    continue
                supp_used_titles.add(title)
                author = f"{random.choice(supp_first_names)} {random.choice(supp_last_names)}"
                desc = random.choice(supp_descriptions[genre_key])
                p = build_book_params(title, author, desc, idx, subjects, dewey_prefix=dewey_prefix, is_fiction=is_fiction)
                if genre_key == "Children's, Middle Grade":
                    last_name = author.split()[-1].upper()[:3]
                    p["call_number"] = f"J {last_name}"
                elif genre_key == "Young Adult, Teen":
                    last_name = author.split()[-1].upper()[:3]
                    p["call_number"] = f"YA {last_name}"
                all_params.append(p)
                idx += 1
                supp_count += 1
            print(f"  Supplemental books: {supp_count} items")

        total_items = len(all_params)
        print(f"\n  TOTAL items to insert: {total_items}")
        print("=" * 60)

        # --- Bulk insert in batches of 100 ---
        batch_size = 100
        inserted = 0
        errors = 0
        for batch_start in range(0, len(all_params), batch_size):
            batch = all_params[batch_start:batch_start + batch_size]
            batch_num = (batch_start // batch_size) + 1
            try:
                for params in batch:
                    await session.execute(INSERT_SQL, params)
                await session.flush()
                inserted += len(batch)
                print(f"  Batch {batch_num}: inserted {len(batch)} items (total: {inserted})")
            except Exception as exc:
                await session.rollback()
                print(f"  Batch {batch_num}: ERROR - {type(exc).__name__}: {exc}")
                errors += len(batch)
                # Try inserting one by one to salvage what we can
                for params in batch:
                    try:
                        await session.execute(INSERT_SQL, params)
                        await session.flush()
                        inserted += 1
                        errors -= 1
                    except Exception as inner_exc:
                        await session.rollback()
                        print(f"    SKIP: {params['title']} - {type(inner_exc).__name__}: {inner_exc}")

        await session.commit()

        # --- Reset sequence ---
        await session.execute(text("SELECT setval('catalog_items_id_seq', (SELECT MAX(id) FROM catalog_items))"))
        await session.commit()

        # --- Final stats ---
        r = await session.execute(text("SELECT COUNT(*) FROM catalog_items"))
        final_count = r.scalar()

        r = await session.execute(text("""
            SELECT item_type, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY item_type
            ORDER BY cnt DESC
        """))
        type_dist = r.fetchall()

        r = await session.execute(text("""
            SELECT status, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY status
            ORDER BY cnt DESC
        """))
        status_dist = r.fetchall()

        r = await session.execute(text("""
            SELECT location, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY location
            ORDER BY cnt DESC
        """))
        branch_dist = r.fetchall()

    await engine.dispose()

    print("\n" + "=" * 60)
    print("ENRICHMENT COMPLETE")
    print("=" * 60)
    print(f"\n  Inserted: {inserted}")
    print(f"  Errors:   {errors}")
    print(f"  Total catalog items: {final_count}")

    print("\n  Type distribution:")
    for row in type_dist:
        print(f"    {row[0]:15s} {row[1]:5d}")

    print("\n  Status distribution:")
    for row in status_dist:
        print(f"    {row[0]:20s} {row[1]:5d}")

    print("\n  Branch distribution:")
    for row in branch_dist:
        loc = row[0] or "(no location)"
        print(f"    {loc:35s} {row[1]:5d}")

    print("\n" + "=" * 60)
    print("Done!")


if __name__ == "__main__":
    asyncio.run(main())
