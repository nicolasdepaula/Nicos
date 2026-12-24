"""Spots tools/clean_strays.py can't tell by rule, found by eye and named by hand: {"folder/sprite": [(x, y), ...]},
in the sprite's own pixels (for a face, its box in faces.webp).

FLECKS: sheet paper left in the figure: slivers caught in the hair, a rim beside an arm. Each is a seed: the pale patch
there comes off. Shoelaces, earrings, studs, zips, glints, teeth and collars look the same to a rule, so they aren't here.
HOLES: the opposite, art that was cut out as if it were paper (an eye's white, a collar, a phone's screen): painted back in.
A third number in a hole is the colour to paint it with, where off-white is wrong.
"""
FLECKS = {
    "enemies/birthday_boy_down": [(109, 52)], "enemies/carnivorous_bloom": [(116, 59)], "enemies/carnivorous_bloom_down": [(80, 65), (127, 39), (141, 60)], "enemies/carnivorous_bloom_hit": [(26, 86), (88, 158), (96, 131)],
    "enemies/drowning_spirit": [(73, 47)], "enemies/drowning_spirit_down": [(109, 65), (118, 73)], "enemies/drowning_spirit_hit": [(107, 30)], "enemies/eggspawn": [(57, 76)],
    "enemies/eggspawn_down": [(26, 62)], "enemies/eggspawn_hit": [(35, 164), (40, 54)], "enemies/feral_hound": [(58, 23)], "enemies/feral_hound_hit": [(58, 174), (126, 145)],
    "enemies/hellhound": [(36, 29), (127, 45)], "enemies/hellhound_hit": [(119, 53)], "enemies/horned_fiend": [(38, 122)], "enemies/horned_fiend_hit": [(31, 62)],
    "enemies/mantequero": [(85, 130)], "enemies/mantequero_down": [(45, 11), (67, 11)], "enemies/mantequero_hit": [(70, 115), (79, 142), (104, 36)], "enemies/railway_wraith": [(81, 73)],
    "enemies/shadow_devil": [(120, 162)], "enemies/succubus_down": [(24, 98), (95, 65)], "enemies/winged_thrall_hit": [(159, 63)], "blanche_full/c_punch": [(11, 63)],
    "blanche_full/side": [(34, 103)], "blanche_full/standard": [(10, 58)], "grenkov_full/front": [(28, 100)], "grenkov_full/c_back": [(28, 68)],
    "purrsec/face_yell": [(157, 147)],
    "aoife/front": [(15, 159), (70, 129)], "aoife/standard": [(26, 133)], "aoife/c_punch": [(39, 61)], "aoife/face_smile": [(110, 13)],
    "aoife/face_grin": [(109, 14)], "aoife/face_hurt": [(113, 13)], "aoife/face_shock": [(110, 14)], "aoife/face_happy": [(112, 13)],
    "blanche/front": [(58, 39)], "blanche/face_shock": [(17, 73)], "blanche/face_calm": [(14, 74)], "blanche/face_stern": [(16, 74)], "blanche/face_smile": [(16, 73)],
    "blanche/face_happy": [(16, 73)], "blanche/face_gasp": [(16, 73)], "grenkov/portrait": [(67, 38)], "grenkov/front": [(40, 41)],
    "grenkov/face_stern": [(26, 16), (111, 5)], "grenkov/face_grin": [(26, 16), (110, 3)], "grenkov/face_laugh": [(23, 17), (125, 23)],
    "grenkov/face_squint": [(27, 14)], "grenkov/face_shock": [(99, 6)], "grenkov/face_calm": [(31, 10)], "isabella/back": [(76, 54)],
    "isabella/front": [(18, 53), (25, 60), (78, 134)], "isabella/side": [(26, 117)], "isabella/c_back": [(30, 41), (38, 106)],
    "isabella/c_special": [(21, 59), (40, 133)], "isabella/c_punch": [(28, 56), (110, 83), (95, 57), (106, 84)],
    "isabella/face_calm": [(4, 74)], "isabella/face_stern": [(3, 74)], "isabella/face_squint": [(2, 74)], "isabella/face_angry": [(5, 74)],
    "isabella/face_smile": [(5, 74)], "kaz/front": [(26, 95)], "kaz/face_wink": [(25, 85)], "protagonist/face_happy": [(17, 78)], "protagonist/c_back": [(92, 11), (48, 38)],
    "winnie/standard": [(31, 45), (38, 45), (58, 47)], "winnie/back": [(51, 43), (34, 43), (26, 91), (21, 105), (29, 32)], "winnie/side": [(61, 27), (26, 44)],
    "winnie/front": [(50, 44), (26, 47), (33, 45), (56, 46), (58, 89)], "winnie/c_kick": [(29, 35), (25, 49)], "winnie/c_item": [(36, 33)],
    "winnie/c_punch": [(40, 49)], "winnie/c_special": [(38, 60), (41, 52), (48, 60)], "winnie/portrait": [(18, 226)],
    "winnie/face_calm": [(95, 102)], "winnie/face_wink": [(1, 92), (16, 102)], "winnie/face_laugh": [(15, 108), (78, 114), (28, 108)],
    "winnie/face_smile": [(78, 116), (25, 107), (13, 102)], "winnie/face_shout": [(76, 116), (25, 108)], "winnie/face_smug": [(72, 117)],
    "apeiron/front": [(72, 121), (70, 113)], "kratos/front": [(75, 144)], "kratos/back": [(24, 97), (24, 102)],
    "metanoia/back": [(20, 121)], "metanoia/face_hurt": [(28, 82)], "metanoia/face_shock": [(26, 85)],
    "harmonia/face_stern": [(33, 86), (43, 139)], "harmonia/face_grin": [(71, 4), (87, 9)], "harmonia/face_shock": [(99, 35)],
    "harmonia/face_happy": [(88, 9)], "genesis/face_grin": [(45, 2)], "gnosis/face_grin": [(41, 3)],
    "gnosis/face_hurt": [(28, 87), (69, 4), (85, 7)], "enemies/witch_leather": [(94, 57), (171, 10)],
    "enemies/witch_goth_hit": [(138, 32), (155, 12)], "enemies/witch_leather_down": [(83, 204)], "enemies/witch_fang_hit": [(299, 105), (191, 50), (303, 62)],
    "enemies/corrupt_cop": [(66, 122), (67, 125)], "enemies/gang_leader": [(59, 76)], "enemies/serial_killer_hit": [(56, 143)],
    "enemies/masked_boss_hit": [(35, 140)], "enemies/sniper_hit": [(53, 139)], "enemies/chemist_hit": [(49, 138)],
    "enemies/private_security_hit": [(46, 29)], "enemies/hitman_hit": [(22, 55)], "enemies/assassin_hit": [(88, 38), (78, 42)],
    "enemies/infant_revenant": [(339, 223), (245, 133)], "enemies/infant_revenant_hit": [(357, 100)],
    "enemies/infant_revenant_down": [(562, 355), (40, 364)],
    "enemies/bloated_mass": [(108, 82)], "enemies/bloated_mass_down": [(72, 52), (12, 52), (4, 42), (80, 52)],
    "enemies/bloated_mass_hit": [(86, 90), (45, 117), (2, 116), (61, 10), (67, 17), (24, 19), (3, 33)],
    "blanche/portrait": [(29, 134), (17, 140), (22, 147), (243, 139)], "enemies/witch_fang": [(86, 84), (88, 91)], "enemies/witch_fang_down": [(60, 127), (65, 141)], "enemies/witch_goth_down": [(136, 19)], "apeiron/standard": [(25, 117)], "winnie/c_back": [(54, 34)],
    
}
LACE, SHOE, HEM, GLOW, SCREEN = (222, 218, 208), (120, 110, 108), (206, 212, 220), (196, 232, 246), (232, 240, 242)
HOLES = {
    "aoife/back": [(30, 148, HEM)], "aoife/c_special": [(81, 139, HEM), (97, 131, HEM), (117, 65, GLOW), (137, 236, SHOE), (128, 217, SHOE)],
    "aoife/c_back": [(79, 147, HEM), (92, 139, HEM)], "aoife/c_punch": [(122, 215, SHOE), (127, 226, SHOE), (124, 222, SHOE)],
    "aoife/c_item": [(104, 215, SHOE)],
    "isabella/standard": [(42, 61), (46, 71)], "isabella/front": [(40, 69), (39, 59), (49, 69)],
    "kaz/portrait": [(156, 123), (176, 131), (167, 119, (150, 130, 120))], "kaz/c_special": [(138, 119, GLOW)],
    "protagonist/standard": [(86, 246, LACE)], "protagonist/front": [(22, 242, LACE)], "protagonist/side": [(41, 245, LACE)],
    "protagonist/special": [(99, 76, LACE)],
    "winnie/portrait": [(165, 124), (215, 153), (158, 167), (168, 168)], "winnie/front": [(64, 224, LACE), (72, 224, LACE), (69, 221, LACE)],
    "apeiron/c_item": [(101, 39, SCREEN)], "genesis/c_item": [(98, 41, SCREEN)], "gnosis/c_item": [(99, 41, SCREEN)],
    "harmonia/c_item": [(97, 40, SCREEN)],
    "enemies/infant_revenant": [(184, 64), (140, 54)], "enemies/infant_revenant_hit": [(288, 71), (254, 47)],
    "enemies/infant_revenant_down": [(193, 335)], "enemies/street_thug_hit": [(191, 59)], "enemies/executive_hit": [(21, 36, (150, 140, 140))],
    "enemies/showman_down": [(187, 161, (236, 228, 226))], "enemies/witch_lace_hit": [(131, 99, (190, 160, 172)), (137, 96, (190, 160, 172))], "oldman/face_pray": [(141, 50, (74, 44, 34))],
}
