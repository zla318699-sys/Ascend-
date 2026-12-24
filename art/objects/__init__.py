"""Every object by name, with its builder and, where the usual camera does not suit it, its own view."""

from objects import foliage, palace, screens, seed, subjects

CATALOGUE = {
    "seed": {"build": seed.build},
    "book": {"build": screens.book},
    "cabinet": {"build": screens.cabinet},
    "cards": {"build": screens.cards},
    "hourglass": {"build": screens.hourglass},
    "sundial": {"build": screens.sundial},
    "lens": {"build": screens.lens},
    "rings": {"build": screens.rings},
    "bench": {"build": screens.bench},
    "swatches": {"build": screens.swatches},
    "key": {"build": screens.key},
    "chest": {"build": screens.chest},
    "switch": {"build": subjects.switch},
    "processor": {"build": subjects.processor},
    "computer": {"build": subjects.computer},
    "events": {"build": subjects.events},
    "system": {"build": subjects.system},
    "database": {"build": subjects.database},
    "report": {"build": subjects.report},
    "notebook": {"build": subjects.notebook},
    "palace": {"build": palace.build, "view": palace.VIEW, "shape": palace.SHAPE},
    "foliage": {"build": foliage.build, "view": foliage.VIEW, "shape": foliage.SHAPE, "plain": True},
}
