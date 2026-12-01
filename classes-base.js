/* Base active abilities; no deliberate ruby modifiers. Numerical values are normalized. */
window.COMBAT_CLASSES={
  "old": {
    "mage": {
      "name": "Волшебник",
      "resource": {
        "fire": [
          "Сила огня",
          5
        ],
        "ice": [
          "Сила льда",
          5
        ],
        "light": [
          "Сила молний",
          5
        ]
      },
      "cycle": "elements",
      "skills": {
        "om_fire": {
          "n": "Огненная стрела",
          "kind": "attack",
          "cast": 2,
          "cd": 0,
          "cost": 350,
          "power": 10500,
          "art": "shortdot",
          "desc": "Подготавливаемая атака огнём."
        },
        "om_ice": {
          "n": "Ледяная стрела",
          "kind": "attack",
          "cast": 2,
          "cd": 0,
          "cost": 350,
          "power": 10000,
          "art": "heavy",
          "desc": "Подготавливаемая атака льдом."
        },
        "om_shock": {
          "n": "Электрошок",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 300,
          "power": 4800,
          "art": "bolt",
          "desc": "Мгновенный удар; двойной базовый урон при HP цели ниже 25%.",
          "execute": 0.25,
          "executeMult": 2
        },
        "om_burn": {
          "n": "Огненный удар",
          "kind": "dot",
          "cast": 1.5,
          "cd": 0,
          "cost": 500,
          "power": 3300,
          "art": "shortdot",
          "desc": "Прямой удар огнём и горение каждые 2 с на протяжении 6 с. Требует 2 силы огня.",
          "direct": 6500,
          "dur": 6,
          "interval": 2,
          "spend": {
            "fire": 2
          }
        },
        "om_comet": {
          "n": "Ледяная комета",
          "kind": "attack",
          "cast": 1,
          "cd": 10,
          "cost": 500,
          "power": 15500,
          "art": "heavy",
          "desc": "Сильная атака льдом, требует 2 силы льда.",
          "spend": {
            "ice": 2
          }
        },
        "om_ward": {
          "n": "Стихийный щит",
          "kind": "shield",
          "cast": 0,
          "cd": 0,
          "cost": 500,
          "power": 0,
          "art": "guard",
          "desc": "Три щита против прямого магического урона; восстановление через 45 с после потери последнего.",
          "shieldHits": 3,
          "shieldAbsorb": 7000,
          "dur": 180,
          "shieldRecharge": 45,
          "magicOnly": true
        }
      }
    },
    "bard": {
      "name": "Бард",
      "base": "energy",
      "skills": {
        "ob_dissonance": {
          "n": "Диссонанс",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 18,
          "power": 5200,
          "art": "bolt",
          "desc": "Аккорд наносит астральный урон и накладывает молчание на 1 с.",
          "controlDur": 1,
          "silence": true
        },
        "ob_elegy": {
          "n": "Элегия",
          "kind": "dot",
          "cast": 0,
          "cd": 0,
          "cost": 20,
          "power": 1800,
          "art": "buff",
          "desc": "Поддерживаемая песня, наносящая урон противнику. В лаборатории действует до конца боя, шаг 2 с.",
          "dur": 180,
          "interval": 2,
          "persistent": true
        },
        "ob_solo": {
          "n": "Соло",
          "kind": "attack",
          "cast": 0,
          "cd": 90,
          "cost": 0,
          "power": 3100,
          "art": "heavy",
          "desc": "Шесть последовательных ударов аккорда на максимальном ранге без затрат энергии; в модели один противник.",
          "hits": 6
        },
        "ob_blade": {
          "n": "Танцующий клинок",
          "kind": "channel",
          "cast": 6,
          "cd": 20,
          "cost": 25,
          "power": 3000,
          "art": "heavy",
          "desc": "Пять атак оружием в течение 6 с.",
          "ticks": 5,
          "school": "physical"
        },
        "ob_barrier": {
          "n": "Акустический барьер",
          "kind": "guard",
          "cast": 5,
          "cd": 4,
          "cost": 22,
          "power": 0,
          "art": "guard",
          "desc": "Барьер с вероятностным поглощением и ответным уроном. Длительность и величины поглощения условные.",
          "dur": 5,
          "guardPct": 0.45,
          "guardChance": 0.5,
          "reflect": 0.15
        },
        "ob_nocturne": {
          "n": "Ноктюрн",
          "kind": "hot",
          "cast": 0,
          "cd": 0,
          "cost": 20,
          "power": 3000,
          "art": "heal",
          "desc": "Песня восстанавливает здоровье раз в 4 с. Пороговый эффект Ноктюрна здесь не моделируется.",
          "dur": 180,
          "interval": 4,
          "persistent": true
        }
      }
    },
    "mystic": {
      "name": "Мистик",
      "resource": {
        "concentration": [
          "Концентрация",
          5
        ]
      },
      "skills": {
        "op_shock": {
          "n": "Психический шок",
          "kind": "attack",
          "cast": 0,
          "cd": 2.5,
          "cost": 400,
          "power": 6000,
          "art": "bolt",
          "desc": "Астральный удар; шанс концентрации 20%, после неудачи увеличивается на 20 п.п.",
          "concentration": true,
          "shared": "psychic"
        },
        "op_contact": {
          "n": "Контакт разумов",
          "kind": "mark",
          "cast": 2,
          "cd": 0,
          "cost": 300,
          "power": 0,
          "art": "buff",
          "desc": "Ментальная связь с целью увеличивает урон мистика по ней на 20%.",
          "dur": 180,
          "markMult": 1.2
        },
        "op_crush": {
          "n": "Потрясение",
          "kind": "attack",
          "cast": 0.5,
          "cd": 3,
          "cost": 400,
          "power": 14500,
          "art": "heavy",
          "desc": "Астральная атака, расходует один уровень концентрации.",
          "spend": {
            "concentration": 1
          }
        },
        "op_pyro": {
          "n": "Пирокинез",
          "kind": "attack",
          "cast": 2.5,
          "cd": 0,
          "cost": 450,
          "power": 12500,
          "art": "shortdot",
          "desc": "Огненная атака с нарастающим шансом концентрации.",
          "concentration": true,
          "shared": "psychic"
        },
        "op_focus": {
          "n": "Концентрация",
          "kind": "resource",
          "cast": 0,
          "cd": 90,
          "cost": 0,
          "power": 0,
          "art": "mana",
          "desc": "Мгновенно даёт 2 уровня концентрации.",
          "gain": {
            "concentration": 2
          }
        },
        "op_form": {
          "n": "Астральная форма",
          "kind": "shield",
          "cast": 0,
          "cd": 30,
          "cost": 500,
          "power": 0,
          "art": "guard",
          "desc": "Поглощает урон в течение 9 с до исчерпания объёма щита.",
          "dur": 9,
          "shieldAbsorb": 20000
        },
        "op_body": {
          "n": "Коррекция тела",
          "kind": "hot",
          "cast": 0,
          "cd": 30,
          "cost": 650,
          "power": 2500,
          "art": "heal",
          "desc": "Мгновенное исцеление и затем лечение каждые 2 с в течение 10 с. Очищение не моделируется.",
          "directHeal": 7000,
          "dur": 10,
          "interval": 2
        },
        "op_pulse": {
          "n": "Импульс",
          "kind": "control",
          "cast": 0,
          "cd": 23,
          "cost": 350,
          "power": 4000,
          "art": "stun",
          "desc": "Наносит урон и оглушает на 2 с; перемещение не моделируется.",
          "dur": 2
        }
      }
    },
    "priest": {
      "name": "Жрец",
      "resource": {
        "faith": [
          "Фанатизм",
          5
        ]
      },
      "cycle": "faith",
      "skills": {
        "oh_kar": {
          "n": "Кара",
          "kind": "attack",
          "cast": 2.5,
          "cd": 0,
          "cost": 400,
          "power": 12500,
          "art": "heavy",
          "desc": "Подготавливаемая атака Светом."
        },
        "oh_verdict": {
          "n": "Вердикт",
          "kind": "attack",
          "cast": 0,
          "cd": 2.6,
          "cost": 350,
          "power": 6500,
          "art": "bolt",
          "desc": "Удар оружием.",
          "school": "physical"
        },
        "oh_fire": {
          "n": "Очистительный огонь",
          "kind": "dot",
          "cast": 0,
          "cd": 0,
          "cost": 500,
          "power": 2200,
          "art": "shortdot",
          "desc": "Прямой урон и затем урон Светом каждые 2 с в течение 14 с.",
          "direct": 3500,
          "dur": 14,
          "interval": 2
        },
        "oh_particle": {
          "n": "Частица света",
          "kind": "attack",
          "cast": 4,
          "cd": 0,
          "cost": 650,
          "power": 17000,
          "art": "heavy",
          "desc": "В состоянии фанатизма подготавливается мгновенно и расходует один уровень.",
          "instantWith": "faith"
        },
        "oh_heal": {
          "n": "Исцеляющий свет",
          "kind": "heal",
          "cast": 2.5,
          "cd": 0,
          "cost": 850,
          "power": 15500,
          "art": "heal",
          "desc": "Восстанавливает собственное здоровье."
        },
        "oh_shield": {
          "n": "Щит святости",
          "kind": "guard",
          "cast": 0,
          "cd": 180,
          "cost": 500,
          "power": 0,
          "art": "guard",
          "desc": "Неуязвимость к атакам на 5 с, оружейные умения заблокированы.",
          "dur": 5,
          "guardPct": 1,
          "blockPhysical": true
        },
        "oh_blind": {
          "n": "Ослепление",
          "kind": "control",
          "cast": 0,
          "cd": 30,
          "cost": 350,
          "power": 0,
          "art": "stun",
          "desc": "Ослепляет цель на 5 с; в модели блокирует применение умений.",
          "dur": 5
        },
        "oh_bless": {
          "n": "Благословление",
          "kind": "hot",
          "cast": 0,
          "cd": 30,
          "cost": 550,
          "power": 2300,
          "art": "heal",
          "desc": "Восстанавливает здоровье каждые 2 с в течение 14 с.",
          "dur": 14,
          "interval": 2
        },
        "oh_great": {
          "n": "Великое исцеление",
          "kind": "heal",
          "cast": 5,
          "cd": 60,
          "cost": 1300,
          "power": 28000,
          "art": "heal",
          "desc": "Базовое умение старого калькулятора. В состоянии фанатизма подготавливается мгновенно.",
          "instantWith": "faith"
        },
        "oh_cure": {
          "n": "Исцеление",
          "kind": "heal",
          "cast": 2,
          "cd": 30,
          "cost": 950,
          "power": 19000,
          "art": "heal",
          "desc": "Базовое исцеление; на третьем ранге КД 30 с."
        }
      }
    }
  },
  "new": {
    "mage": {
      "name": "Волшебник",
      "resource": {
        "fire": [
          "Стихия огня",
          5
        ],
        "ice": [
          "Стихия льда",
          5
        ],
        "light": [
          "Стихия молний",
          5
        ]
      },
      "skills": {
        "nm_arrow": {
          "n": "Огненная стрела",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 5300,
          "art": "shortdot",
          "desc": "Мгновенная атака огнём."
        },
        "nm_ball": {
          "n": "Огненный шар",
          "kind": "attack",
          "cast": 2.5,
          "cd": 0,
          "cost": 0,
          "power": 12000,
          "art": "shortdot",
          "desc": "Атака огнём, даёт 1 стихию огня.",
          "gain": {
            "fire": 1
          }
        },
        "nm_ice": {
          "n": "Ледяная стрела",
          "kind": "attack",
          "cast": 2,
          "cd": 0,
          "cost": 0,
          "power": 10000,
          "art": "heavy",
          "desc": "Атака льдом, даёт 1 стихию льда. Замедление не влияет на стационарную дуэль.",
          "gain": {
            "ice": 1
          }
        },
        "nm_light": {
          "n": "Разряд молнии",
          "kind": "attack",
          "cast": 2,
          "cd": 0,
          "cost": 0,
          "power": 11500,
          "art": "bolt",
          "desc": "Атака молнией, даёт 1 стихию молний.",
          "gain": {
            "light": 1
          }
        },
        "nm_flash": {
          "n": "Вспышка",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 15500,
          "art": "shortdot",
          "desc": "Мгновенная атака огнём, требует 3 стихии огня.",
          "spend": {
            "fire": 3
          }
        },
        "nm_comet": {
          "n": "Ледяная комета",
          "kind": "attack",
          "cast": 0,
          "cd": 2,
          "cost": 0,
          "power": 14500,
          "art": "heavy",
          "desc": "Атака льдом, требует 2 стихии льда.",
          "spend": {
            "ice": 2
          }
        },
        "nm_orbs": {
          "n": "Шаровые молнии",
          "kind": "channel",
          "cast": 1.5,
          "cd": 0,
          "cost": 0,
          "power": 5500,
          "art": "bolt",
          "desc": "Три последовательных разряда за 1,5 с. Требует 2 стихии молний.",
          "ticks": 3,
          "spend": {
            "light": 2
          }
        },
        "nm_trial": {
          "n": "Испытание огнём",
          "kind": "dot",
          "cast": 0,
          "cd": 15,
          "cost": 0,
          "power": 2100,
          "art": "shortdot",
          "desc": "Прямой удар и горение каждую секунду в течение 10 с. Требует 1 стихию огня.",
          "direct": 5000,
          "dur": 10,
          "interval": 1,
          "spend": {
            "fire": 1
          }
        },
        "nm_barrier": {
          "n": "Колдовской барьер",
          "kind": "guard",
          "cast": 0,
          "cd": 35,
          "cost": 0,
          "power": 0,
          "art": "guard",
          "desc": "Снижает входящий урон на 60% на 6 с.",
          "dur": 6,
          "guardPct": 0.6
        },
        "nm_call": {
          "n": "Зов стихий",
          "kind": "resource",
          "cast": 0,
          "cd": 120,
          "cost": 0,
          "power": 0,
          "art": "mana",
          "desc": "Даёт по 5 единиц всех трёх стихий.",
          "gain": {
            "fire": 5,
            "ice": 5,
            "light": 5
          }
        },
        "nm_silence": {
          "n": "Безмолвие",
          "kind": "control",
          "cast": 0,
          "cd": 60,
          "cost": 0,
          "power": 0,
          "art": "interrupt",
          "desc": "Немота на 4 с; запрещает подготовку заклинаний и прерывает текущий каст.",
          "dur": 4,
          "silence": true
        },
        "nm_disintegrate": {
          "n": "Дезинтеграция",
          "kind": "attack",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 14500,
          "art": "shortdot",
          "desc": "Тратит 1 стихию огня, наносит урон, накладывает раны и уязвимость на 2 с. В модели уязвимость +25% входящего урона; аспект поддержки продлевает эффект.",
          "spend": {
            "fire": 1
          },
          "vulnerability": 0.25,
          "vulnerabilityDur": 2,
          "supportEffect": true
        }
      }
    },
    "bard": {
      "name": "Бард",
      "resource": {
        "tempo": [
          "Темп",
          5
        ]
      },
      "skills": {
        "nb_dissonance": {
          "n": "Диссонанс",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 5500,
          "art": "bolt",
          "desc": "Астральный аккорд, наращивает темп на 1.",
          "gain": {
            "tempo": 1
          }
        },
        "nb_solo": {
          "n": "Соло",
          "kind": "attack",
          "cast": 0,
          "cd": 6,
          "cost": 0,
          "power": 6500,
          "art": "buff",
          "desc": "Динамичный проигрыш наносит урон и усиливает следующий этюд. Величина усиления нормирована.",
          "nextEtude": 1.4,
          "dur": 10
        },
        "nb_blade": {
          "n": "Летающий клинок",
          "kind": "attack",
          "cast": 0,
          "cd": 3,
          "cost": 0,
          "power": 10500,
          "art": "heavy",
          "desc": "Этюд — направленная атака оружием. Может расходовать эффект Соло.",
          "etude": true,
          "school": "physical"
        },
        "nb_dance": {
          "n": "Танцующий клинок",
          "kind": "channel",
          "cast": 2,
          "cd": 5,
          "cost": 0,
          "power": 3300,
          "art": "heavy",
          "desc": "Четыре удара за время поддержания этюда (2 с в модели).",
          "ticks": 4,
          "etude": true,
          "school": "physical"
        },
        "nb_barrier": {
          "n": "Акустический барьер",
          "kind": "guard",
          "cast": 0,
          "cd": 35,
          "cost": 0,
          "power": 0,
          "art": "guard",
          "desc": "Снижает входящий урон и возвращает часть противнику. Величины и длительность нормированы.",
          "dur": 6,
          "guardPct": 0.6,
          "reflect": 0.2,
          "spend": {
            "tempo": 1
          }
        },
        "nb_throw": {
          "n": "Сокрушительный бросок",
          "kind": "control",
          "cast": 0,
          "cd": 50,
          "cost": 0,
          "power": 0,
          "art": "stun",
          "desc": "Дезориентирует противника на 3 с.",
          "dur": 3
        },
        "nb_valour": {
          "n": "Доблесть",
          "kind": "buff",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 0,
          "art": "buff",
          "desc": "Боевая поддержка: повышает наносимый урон членов группы. В дуэли применяется к себе; величина и базовая длительность условные.",
          "dur": 6,
          "buffPct": 0.2,
          "supportEffect": true,
          "aspects": [
            "support"
          ]
        },
        "nb_overture": {
          "n": "Увертюра",
          "kind": "dispel",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 0,
          "art": "interrupt",
          "desc": "Аспект Поддержки: развеивает случайный положительный магический эффект противника. В дуэли действует на моделируемые бафы, щиты и усиления.",
          "aspects": [
            "support"
          ]
        }
      }
    },
    "mystic": {
      "name": "Мистик",
      "resource": {
        "stress": [
          "Стресс",
          100
        ]
      },
      "skills": {
        "np_attack": {
          "n": "Психическая атака",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 5500,
          "art": "bolt",
          "desc": "Ментальное усилие наносит цели астральный урон. Эффекты вех не учитываются.",
          "stressSafe": true
        },
        "np_burn": {
          "n": "Опаление",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 4000,
          "art": "shortdot",
          "desc": "Мистик вызывает астральное пламя, наносящее урон цели. Эффекты вех не учитываются.",
          "stressSafe": true
        },
        "np_torture": {
          "n": "Истязание",
          "kind": "attack",
          "cast": 0,
          "cd": 16,
          "cost": 0,
          "power": 13000,
          "art": "heavy",
          "desc": "Мистик силой мысли сокрушает внутренности цели. Эффекты вех не учитываются.",
          "stressSafe": true
        },
        "np_agony": {
          "n": "Агония",
          "kind": "dot",
          "cast": 0,
          "cd": 20,
          "cost": 0,
          "power": 2200,
          "art": "longdot",
          "desc": "Внушение боли: урон каждую секунду в течение 8 с.",
          "dur": 8,
          "interval": 1
        },
        "np_choke": {
          "n": "Удушение",
          "kind": "channel",
          "cast": 2.5,
          "cd": 8,
          "cost": 0,
          "power": 3200,
          "art": "longdot",
          "desc": "Пять тиков; добавляет стресс. Урон выше при низком стрессе на старте.",
          "ticks": 5,
          "stressTick": 12,
          "lowStress": true
        },
        "np_psychosis": {
          "n": "Психоз",
          "kind": "channel",
          "cast": 2.5,
          "cd": 8,
          "cost": 0,
          "power": 2500,
          "art": "heavy",
          "desc": "Пять тиков. Каждый 1 стресс на старте повышает урон на 1,5%. Дополнительное расходование стресса вехами не моделируется.",
          "ticks": 5,
          "stressSafe": true,
          "psychosis": true
        },
        "np_meditation": {
          "n": "Медитация",
          "kind": "resource",
          "cast": 0,
          "cd": 15,
          "cost": 0,
          "power": 0,
          "art": "mana",
          "desc": "Мгновенно снижает стресс на 8. Каждое последующее умение в течение 6 с дополнительно снижает стресс на 2.",
          "stressDelta": -8,
          "stressSafe": true,
          "meditationDur": 6
        },
        "np_form": {
          "n": "Астральная форма",
          "kind": "guard",
          "cast": 0,
          "cd": 35,
          "cost": 0,
          "power": 0,
          "art": "guard",
          "desc": "Снижает входящий урон на 60%; длительность 6 с условная.",
          "dur": 6,
          "guardPct": 0.6,
          "stressSafe": true
        },
        "np_horror": {
          "n": "Ужас",
          "kind": "control",
          "cast": 0,
          "cd": 90,
          "cost": 0,
          "power": 0,
          "art": "stun",
          "desc": "Пугает цель на 4 с; в стационарной модели блокирует умения.",
          "dur": 4
        },
        "np_hypnosis": {
          "n": "Гипноз",
          "kind": "control",
          "cast": 2,
          "cd": 60,
          "cost": 0,
          "power": 0,
          "art": "stun",
          "desc": "Внушение: лишает цель возможности действовать на 30 с. Полученный урон прекращает эффект, если HP цели ниже 90%. Каст и КД условные.",
          "dur": 30,
          "breakOnDamage": true
        }
      }
    },
    "priest": {
      "name": "Жрец",
      "resource": {
        "faith": [
          "Фанатизм",
          5
        ]
      },
      "skills": {
        "nh_verdict": {
          "n": "Приговор",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 4500,
          "art": "bolt",
          "desc": "Направленная атака оружием. Без дополнительных эффектов вех.",
          "school": "physical"
        },
        "nh_kar": {
          "n": "Кара небесная",
          "kind": "attack",
          "cast": 2.5,
          "cd": 0,
          "cost": 0,
          "power": 10000,
          "art": "heavy",
          "desc": "Атака Светом. Исступление позволяет применить её мгновенно.",
          "light": true,
          "rapture": true
        },
        "nh_particle": {
          "n": "Частица Света",
          "kind": "attack",
          "cast": 0,
          "cd": 0,
          "cost": 0,
          "power": 6000,
          "art": "heavy",
          "desc": "Атака Светом: при наличии фанатизма расходует 1 уровень и наносит вдвое больше урона.",
          "light": true,
          "bonusSpend": "faith",
          "bonusMult": 2
        },
        "nh_fire": {
          "n": "Очистительный огонь",
          "kind": "dot",
          "cast": 0,
          "cd": 10,
          "cost": 0,
          "power": 1800,
          "art": "shortdot",
          "desc": "Прямой урон и десять тиков Светом за 10 с (снимок калькулятора).",
          "direct": 3500,
          "dur": 10,
          "interval": 1,
          "light": true
        },
        "nh_prayer": {
          "n": "Пылкая молитва",
          "kind": "resource",
          "cast": 0,
          "cd": 60,
          "cost": 0,
          "power": 0,
          "art": "buff",
          "desc": "Дарует 3 единицы фанатизма. Бонус урона от вехи не учитывается.",
          "gain": {
            "faith": 3
          }
        },
        "nh_rapture": {
          "n": "Исступление",
          "kind": "charge",
          "cast": 0,
          "cd": 40,
          "cost": 0,
          "power": 0,
          "art": "buff",
          "desc": "Даёт возможность мгновенно применить Кару небесную до пяти раз в течение 20 с.",
          "dur": 20,
          "charges": 5
        },
        "nh_heal": {
          "n": "Целительный Свет",
          "kind": "heal",
          "cast": 2.5,
          "cd": 0,
          "cost": 0,
          "power": 14500,
          "art": "heal",
          "desc": "Исцеляет дружественную цель. В модели доступно только в Аспекте Исцеления.",
          "aspects": [
            "heal"
          ]
        },
        "nh_armor": {
          "n": "Броня света",
          "kind": "guard",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 0,
          "art": "guard",
          "desc": "Временно снижает входящий урон. Величина и длительность условные.",
          "dur": 6,
          "guardPct": 0.6
        },
        "nh_blind": {
          "n": "Ослепление",
          "kind": "control",
          "cast": 0,
          "cd": 60,
          "cost": 0,
          "power": 0,
          "art": "stun",
          "desc": "Яркая вспышка Света ослепляет противника на 4 с; в стационарной модели блокирует применение умений.",
          "dur": 4
        },
        "nh_miracle": {
          "n": "Чудесное исцеление",
          "kind": "heal",
          "cast": 3,
          "cd": 0,
          "cost": 0,
          "power": 21000,
          "art": "heal",
          "desc": "При наличии фанатизма тратит 1 единицу и подготавливается мгновенно.",
          "instantWith": "faith",
          "aspects": [
            "heal"
          ]
        },
        "nh_word": {
          "n": "Святое слово",
          "kind": "shield",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 0,
          "art": "guard",
          "desc": "Окружает дружественную цель барьером на 15 с. Объём поглощения нормирован.",
          "dur": 15,
          "shieldAbsorb": 18000
        },
        "nh_valour": {
          "n": "Доблесть",
          "kind": "buff",
          "cast": 0,
          "cd": 30,
          "cost": 0,
          "power": 0,
          "art": "buff",
          "desc": "Боевая поддержка: повышает наносимый урон членов группы. В дуэли применяется к себе; величина и базовая длительность условные.",
          "dur": 6,
          "buffPct": 0.2,
          "supportEffect": true,
          "aspects": [
            "support"
          ]
        }
      }
    }
  }
};
