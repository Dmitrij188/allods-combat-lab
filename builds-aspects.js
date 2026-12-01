/* Role-linked skill sets; modern aspect is part of each build. */
window.COMBAT_BUILDS={
  "old": {
    "lab": {
      "balanced": {
        "name": "Контрольный · универсальный",
        "role": "hybrid",
        "weights": "balanced",
        "skills": [
          "bolt",
          "heavy",
          "shortdot",
          "longdot",
          "guard",
          "buff",
          "heal",
          "interrupt",
          "stun",
          "mana"
        ]
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "bolt",
          "heavy",
          "shortdot",
          "longdot",
          "buff",
          "interrupt",
          "stun",
          "mana"
        ]
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "bolt",
          "heavy",
          "longdot",
          "guard",
          "heal",
          "interrupt",
          "stun",
          "mana"
        ]
      },
      "sustain": {
        "name": "Исцеление · контрольный",
        "role": "heal",
        "weights": "heal",
        "skills": [
          "bolt",
          "guard",
          "heal",
          "interrupt",
          "mana"
        ]
      }
    },
    "mage": {
      "balanced": {
        "name": "ДД · PvP",
        "role": "damage",
        "weights": "balanced",
        "skills": [
          "om_fire",
          "om_ice",
          "om_shock",
          "om_burn",
          "om_comet",
          "om_ward"
        ]
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "om_fire",
          "om_ice",
          "om_shock",
          "om_burn",
          "om_comet"
        ]
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "om_fire",
          "om_ice",
          "om_shock",
          "om_comet",
          "om_ward"
        ]
      }
    },
    "bard": {
      "balanced": {
        "name": "Гибрид · PvP",
        "role": "hybrid",
        "weights": "balanced",
        "skills": [
          "ob_dissonance",
          "ob_elegy",
          "ob_solo",
          "ob_blade",
          "ob_barrier",
          "ob_nocturne"
        ]
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "ob_dissonance",
          "ob_elegy",
          "ob_solo",
          "ob_blade",
          "ob_barrier"
        ]
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "ob_dissonance",
          "ob_elegy",
          "ob_barrier",
          "ob_nocturne"
        ]
      },
      "control": {
        "name": "Контроль / поддержка",
        "role": "control",
        "weights": "control",
        "skills": [
          "ob_dissonance",
          "ob_elegy",
          "ob_barrier",
          "ob_nocturne",
          "ob_solo"
        ]
      }
    },
    "mystic": {
      "balanced": {
        "name": "Гибрид · PvP",
        "role": "hybrid",
        "weights": "balanced",
        "skills": [
          "op_shock",
          "op_contact",
          "op_crush",
          "op_pyro",
          "op_focus",
          "op_form",
          "op_body",
          "op_pulse"
        ]
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "op_shock",
          "op_contact",
          "op_crush",
          "op_pyro",
          "op_focus",
          "op_form",
          "op_pulse"
        ]
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "op_shock",
          "op_crush",
          "op_focus",
          "op_form",
          "op_body",
          "op_pulse"
        ]
      },
      "control": {
        "name": "Контроль",
        "role": "control",
        "weights": "control",
        "skills": [
          "op_shock",
          "op_contact",
          "op_crush",
          "op_focus",
          "op_form",
          "op_body",
          "op_pulse"
        ]
      }
    },
    "priest": {
      "balanced": {
        "name": "Гибрид · PvP",
        "role": "hybrid",
        "weights": "balanced",
        "skills": [
          "oh_kar",
          "oh_verdict",
          "oh_fire",
          "oh_particle",
          "oh_heal",
          "oh_shield",
          "oh_blind",
          "oh_bless",
          "oh_great",
          "oh_cure"
        ]
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "oh_kar",
          "oh_verdict",
          "oh_fire",
          "oh_particle",
          "oh_heal",
          "oh_shield",
          "oh_blind",
          "oh_bless",
          "oh_great",
          "oh_cure"
        ]
      },
      "sustain": {
        "name": "Исцеление",
        "role": "heal",
        "weights": "heal",
        "skills": [
          "oh_kar",
          "oh_verdict",
          "oh_fire",
          "oh_particle",
          "oh_heal",
          "oh_shield",
          "oh_blind",
          "oh_bless",
          "oh_great",
          "oh_cure"
        ]
      }
    }
  },
  "new": {
    "lab": {
      "balanced": {
        "name": "Контрольный · универсальный",
        "role": "hybrid",
        "weights": "balanced",
        "skills": [
          "bolt",
          "heavy",
          "shortdot",
          "longdot",
          "guard",
          "buff",
          "heal",
          "interrupt",
          "stun"
        ],
        "aspect": "none"
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "bolt",
          "heavy",
          "shortdot",
          "longdot",
          "buff",
          "interrupt",
          "stun"
        ],
        "aspect": "none"
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "bolt",
          "heavy",
          "longdot",
          "guard",
          "heal",
          "interrupt",
          "stun"
        ],
        "aspect": "none"
      },
      "sustain": {
        "name": "Исцеление · контрольный",
        "role": "heal",
        "weights": "heal",
        "skills": [
          "bolt",
          "guard",
          "heal",
          "interrupt"
        ],
        "aspect": "none"
      }
    },
    "mage": {
      "balanced": {
        "name": "ДД · PvP",
        "role": "damage",
        "weights": "balanced",
        "skills": [
          "nm_arrow",
          "nm_ball",
          "nm_ice",
          "nm_light",
          "nm_flash",
          "nm_comet",
          "nm_orbs",
          "nm_trial",
          "nm_barrier",
          "nm_call",
          "nm_silence",
          "nm_disintegrate"
        ],
        "aspect": "damage"
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "nm_arrow",
          "nm_ball",
          "nm_ice",
          "nm_light",
          "nm_flash",
          "nm_comet",
          "nm_orbs",
          "nm_trial",
          "nm_barrier",
          "nm_call",
          "nm_disintegrate"
        ],
        "aspect": "damage"
      },
      "tank": {
        "name": "ДД · выживание",
        "role": "defense",
        "weights": "tank",
        "skills": [
          "nm_arrow",
          "nm_ice",
          "nm_light",
          "nm_comet",
          "nm_orbs",
          "nm_barrier",
          "nm_call",
          "nm_silence"
        ],
        "aspect": "damage"
      },
      "control": {
        "name": "Поддержка · PvP",
        "role": "control",
        "weights": "control",
        "skills": [
          "nm_arrow",
          "nm_ball",
          "nm_ice",
          "nm_light",
          "nm_comet",
          "nm_disintegrate",
          "nm_barrier",
          "nm_call",
          "nm_silence"
        ],
        "aspect": "support"
      }
    },
    "bard": {
      "balanced": {
        "name": "ДД · PvP",
        "role": "damage",
        "weights": "balanced",
        "skills": [
          "nb_dissonance",
          "nb_solo",
          "nb_blade",
          "nb_dance",
          "nb_barrier",
          "nb_throw"
        ],
        "aspect": "damage"
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "nb_dissonance",
          "nb_solo",
          "nb_blade",
          "nb_dance",
          "nb_barrier"
        ],
        "aspect": "damage"
      },
      "control": {
        "name": "Поддержка · PvP",
        "role": "control",
        "weights": "control",
        "skills": [
          "nb_dissonance",
          "nb_solo",
          "nb_blade",
          "nb_barrier",
          "nb_throw",
          "nb_valour",
          "nb_overture"
        ],
        "aspect": "support"
      }
    },
    "mystic": {
      "balanced": {
        "name": "ДД · PvP",
        "role": "damage",
        "weights": "balanced",
        "skills": [
          "np_attack",
          "np_burn",
          "np_torture",
          "np_agony",
          "np_choke",
          "np_psychosis",
          "np_meditation",
          "np_form",
          "np_horror"
        ],
        "aspect": "damage"
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "np_attack",
          "np_burn",
          "np_torture",
          "np_agony",
          "np_choke",
          "np_psychosis",
          "np_meditation",
          "np_form"
        ],
        "aspect": "damage"
      },
      "control": {
        "name": "Поддержка · контроль",
        "role": "control",
        "weights": "control",
        "skills": [
          "np_attack",
          "np_burn",
          "np_agony",
          "np_choke",
          "np_psychosis",
          "np_meditation",
          "np_form",
          "np_horror",
          "np_hypnosis"
        ],
        "aspect": "support"
      }
    },
    "priest": {
      "balanced": {
        "name": "ДД · PvP",
        "role": "damage",
        "weights": "balanced",
        "skills": [
          "nh_verdict",
          "nh_kar",
          "nh_particle",
          "nh_fire",
          "nh_prayer",
          "nh_rapture",
          "nh_armor",
          "nh_blind"
        ],
        "aspect": "damage"
      },
      "attack": {
        "name": "ДД · урон",
        "role": "damage",
        "weights": "attack",
        "skills": [
          "nh_verdict",
          "nh_kar",
          "nh_particle",
          "nh_fire",
          "nh_prayer",
          "nh_rapture",
          "nh_armor",
          "nh_blind"
        ],
        "aspect": "damage"
      },
      "sustain": {
        "name": "Исцеление",
        "role": "heal",
        "weights": "heal",
        "skills": [
          "nh_verdict",
          "nh_kar",
          "nh_particle",
          "nh_prayer",
          "nh_heal",
          "nh_miracle",
          "nh_word",
          "nh_armor",
          "nh_blind"
        ],
        "aspect": "heal"
      },
      "control": {
        "name": "Поддержка · PvP",
        "role": "control",
        "weights": "control",
        "skills": [
          "nh_verdict",
          "nh_kar",
          "nh_particle",
          "nh_fire",
          "nh_prayer",
          "nh_valour",
          "nh_word",
          "nh_armor",
          "nh_blind"
        ],
        "aspect": "support"
      }
    }
  }
};
