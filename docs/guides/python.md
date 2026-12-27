---
title: "Python"
section: how-to
order: 13
description: "Use Nanori from Python: the same people for the same seed, dates as datetime.date, a Faker provider and a command line."
---

## Install

```sh
pip install nanori-names            # Python 3.10 and later
pip install "nanori-names[faker]"   # with the Faker provider
```

The package is `nanori-names` on PyPI. In code you import `nanori`.

There are no dependencies, and one wheel serves Linux, macOS and Windows.

## Make people

```text
import nanori

for p in nanori.people(3, seed="guide", today="2026-12-07"):
    print(p.name.kanji, p.name.katakana, p.birth_date)
```

The names are snake_case (`given_names`, `split_name`, `half_width_katakana`), results are frozen dataclasses, `birth_date` is a `datetime.date`, and `iter_people` yields a long list one person at a time. `nanori.full` has the same functions over every name.

A seed gives the same people as in JavaScript, field for field. Set `today` as well for output that never changes.

## With Faker

```text
from faker import Faker
from nanori.faker import NanoriProvider

fake = Faker("ja_JP")
fake.add_provider(NanoriProvider)
fake.seed_instance(1)
print(fake.nanori_profile(today="2026-12-07"))
```

## Differences from the JavaScript package

The demo's web parts stay in JavaScript. The `nihon-name-generator` functions and `fakerPerson` are not in Python: use the Faker provider. A wrong value raises `ValueError`, and an option that does not exist raises `TypeError`. Years before 1 and after 9999 cannot be a date.

The full list of functions, the comparison with other packages and the licences are in [python/README.md](https://github.com/johnmorrisdotca/nanori/tree/main/python#readme).
