// The course map: which area each course belongs to, and which courses it builds on.
// Links are worked out from the course contents. The official syllabus should confirm them.
window.MAP = {
  areas: {
    "Circuits and electronics": ["EECE 101", "EECE 102", "EECE 105", "EECE 106", "EECE 201", "EECE 202", "EECE 207", "EECE 208", "EECE 303", "EECE 304", "EECE 313", "EECE 314"],
    "Power and machines": ["EECE 203", "EECE 205", "EECE 206", "EECE 222", "EECE 305", "EECE 306", "EECE 471", "EECE 473", "EECE 483", "ME 283", "ME 284"],
    "Signals and communication": ["EECE 217", "EECE 301", "EECE 309", "EECE 310", "EECE 311", "EECE 312", "EECE 401", "EECE 403", "EECE 433", "EECE 435", "EECE 437", "EECE 439", "EECE 441", "EECE 443", "EECE 445"],
    "Chips and devices": ["EECE 315", "EECE 317", "EECE 318", "EECE 405", "EECE 451", "EECE 457", "EECE 459"],
    "Computing and AI": ["CSE 109", "CSE 110", "CSE 371", "EECE 212", "EECE 407"],
    "Maths and science": ["CHEM 101", "CHEM 102", "MATH 101", "MATH 105", "MATH 205", "MATH 213", "PHY 101", "PHY 102", "PHY 103"],
    "General": ["GEBS 101", "GES 101", "LANG 102", "LANG 202", "GEE 201", "GELM 275", "GESL 305", "GERM 352", "GEEM 435", "GEPM 465"],
  },
  // Each line reads left to right: every course builds on the one before it.
  links: `
    EECE 101 > EECE 105 > EECE 201 > EECE 207 > EECE 317 > EECE 457
    EECE 105 > EECE 203 > EECE 205 > EECE 305 > EECE 483
    EECE 305 > EECE 471
    EECE 207 > EECE 473
    EECE 207 > EECE 313 > EECE 314
    EECE 201 > EECE 303 > EECE 317 > EECE 451
    EECE 303 > CSE 371
    EECE 101 > EECE 102
    EECE 105 > EECE 106
    EECE 201 > EECE 202
    EECE 207 > EECE 208
    EECE 205 > EECE 206
    EECE 303 > EECE 304
    EECE 305 > EECE 306
    EECE 309 > EECE 310
    EECE 311 > EECE 312
    EECE 317 > EECE 318
    MATH 101 > MATH 105 > MATH 205 > MATH 213 > EECE 441
    MATH 205 > EECE 301 > EECE 309 > EECE 437 > EECE 439
    EECE 301 > EECE 311 > EECE 407
    EECE 301 > EECE 401
    EECE 309 > EECE 403
    EECE 309 > EECE 443
    EECE 309 > EECE 445
    MATH 105 > EECE 217 > EECE 433
    EECE 217 > EECE 435
    MATH 213 > EECE 407
    PHY 101 > PHY 103 > EECE 315 > EECE 405
    EECE 315 > EECE 459
    EECE 315 > EECE 451
    PHY 101 > PHY 102
    CHEM 101 > CHEM 102
    CSE 109 > CSE 110 > EECE 212
    CSE 109 > CSE 371
    ME 283 > ME 284
    LANG 102 > LANG 202`,
  // Shorter names, so they fit in the map.
  short: {
    "PHY 101": "Waves, Optics and Modern Physics", "EECE 102": "Circuits and Simulation Lab", "MATH 105": "Vectors and Geometry",
    "MATH 205": "Differential Equations", "EECE 313": "Measurement", "EECE 314": "Measurement Lab", "GESL 305": "Environment",
    "EECE 407": "AI and Machine Learning", "GEEM 435": "Engineering Ethics", "GEPM 465": "Project Management",
    "EECE 217": "Electro\u00admagnetics", "EECE 441": "Random Signals", "MATH 101": "Calculus", "EECE 403": "Telecom Engineering",
  },
};
