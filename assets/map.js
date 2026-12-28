// The course map: which area each course belongs to, and which courses it builds on.
// Links are worked out from the course contents. The official syllabus should confirm them.
window.MAP = {
  areas: {
    "Circuits and electronics": ["EEE 101", "EEE 102", "EEE 105", "EEE 106", "EEE 201", "EEE 202", "EEE 207", "EEE 208", "EEE 303", "EEE 304", "EEE 313", "EEE 314"],
    "Power and machines": ["EEE 203", "EEE 205", "EEE 206", "EEE 222", "EEE 305", "EEE 306", "EEE 471", "EEE 473", "EEE 483", "ME 283", "ME 284"],
    "Signals and communication": ["EEE 217", "EEE 301", "EEE 309", "EEE 310", "EEE 311", "EEE 312", "EEE 401", "EEE 403", "EEE 433", "EEE 435", "EEE 437", "EEE 439", "EEE 441", "EEE 443", "EEE 445"],
    "Chips and devices": ["EEE 315", "EEE 317", "EEE 318", "EEE 405", "EEE 451", "EEE 457", "EEE 459"],
    "Computing and AI": ["CSE 109", "CSE 110", "CSE 371", "EEE 212", "EEE 407"],
    "Maths and science": ["CHEM 101", "CHEM 102", "MATH 101", "MATH 105", "MATH 205", "MATH 213", "PHY 101", "PHY 102", "PHY 103"],
    "General": ["GEBS 101", "GES 101", "LANG 102", "LANG 202", "GEE 201", "GELM 275", "GESL 305", "GERM 352", "GEEM 435", "GEPM 465"],
  },
  // Each line reads left to right: every course builds on the one before it.
  links: `
    EEE 101 > EEE 105 > EEE 201 > EEE 207 > EEE 317 > EEE 457
    EEE 105 > EEE 203 > EEE 205 > EEE 305 > EEE 483
    EEE 305 > EEE 471
    EEE 207 > EEE 473
    EEE 207 > EEE 313 > EEE 314
    EEE 201 > EEE 303 > EEE 317 > EEE 451
    EEE 303 > CSE 371
    EEE 101 > EEE 102
    EEE 105 > EEE 106
    EEE 201 > EEE 202
    EEE 207 > EEE 208
    EEE 205 > EEE 206
    EEE 303 > EEE 304
    EEE 305 > EEE 306
    EEE 309 > EEE 310
    EEE 311 > EEE 312
    EEE 317 > EEE 318
    MATH 101 > MATH 105 > MATH 205 > MATH 213 > EEE 441
    MATH 205 > EEE 301 > EEE 309 > EEE 437 > EEE 439
    EEE 301 > EEE 311 > EEE 407
    EEE 301 > EEE 401
    EEE 309 > EEE 403
    EEE 309 > EEE 443
    EEE 309 > EEE 445
    MATH 105 > EEE 217 > EEE 433
    EEE 217 > EEE 435
    MATH 213 > EEE 407
    PHY 101 > PHY 103 > EEE 315 > EEE 405
    EEE 315 > EEE 459
    EEE 315 > EEE 451
    PHY 101 > PHY 102
    CHEM 101 > CHEM 102
    CSE 109 > CSE 110 > EEE 212
    CSE 109 > CSE 371
    ME 283 > ME 284
    LANG 102 > LANG 202`,
  // Shorter names, so they fit in the map.
  short: {
    "PHY 101": "Waves, Optics and Modern Physics", "EEE 102": "Circuits and Simulation Lab", "MATH 105": "Vectors and Geometry",
    "MATH 205": "Differential Equations", "EEE 313": "Measurement", "EEE 314": "Measurement Lab", "GESL 305": "Environment",
    "EEE 407": "AI and Machine Learning", "GEEM 435": "Engineering Ethics", "GEPM 465": "Project Management",
    "EEE 217": "Electro\u00admagnetics", "EEE 441": "Random Signals", "MATH 101": "Calculus", "EEE 403": "Telecom Engineering",
  },
};
