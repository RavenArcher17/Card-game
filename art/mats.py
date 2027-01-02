"""What the four play mats show: one big scene for each family, in the same paint and colours as its cards. Two ideas each.
    python mats.py > mats.json      then paint them 1152 x 672 (24 x 14 inches is the same shape)"""
import json
from prompts import PLACES
STYLE = ("Richly detailed fantasy oil painting, ultra-wide panoramic full-bleed illustration that fills the whole canvas to every edge, painterly brushwork, intricate textures, "
         "dramatic cinematic light with deep shadows and a bright focal glow, cosy, funny and slightly spooky storybook mood, set in a dreaming old town. "
         "A grand sweeping scene with great depth, with lots to discover from the left edge to the right edge. No writing, no letters, no signs, no border.")
MATS = {
    'lamp-a': "A joyful lantern parade winds through a foggy old town at dusk towards the viewer: a grand marshal with a big moustache, red coat and tall hat holds up a blazing torch in the centre, a brown bear in a red scarf marches beside him, "
              "townsfolk on stilts carry glowing paper lanterns, a huge paper dragon lantern curls over the rooftops, hundreds of warm lights.",
    'lamp-b': "High view over a foggy old harbour town at dusk while an old lamplighter on a tall ladder lights the biggest street lamp in the middle, streets of little lamps lighting up one after another on both sides, a kindly lighthouse sweeping a golden beam, fireworks far away.",
    'sleep-a': "A gigantic full moon with a chubby sleeping baby face and a knitted striped nightcap snores above crooked rooftops, breathing out a long silver cloud, while a line of sleepwalkers in nightgowns and nightcaps with arms stretched out tiptoe along the roof ridges, a cat yawning on a chimney, beds floating among the stars.",
    'sleep-b': "An endless sea of patchwork quilts and pillows rolling like ocean waves under an enormous moon, brass beds sailing on it like boats with sleeping people in nightcaps, a gentle whale made of blankets rising in the middle, stars falling softly.",
    'clock-a': "Inside the giant town clock at night: an enormous glowing round clock face seen from behind fills the centre, huge brass gears, swinging pendulums and springs on both sides, tiny clockmenders on ladders and walkways oiling the wheels, a clockwork rhino and a brass owl among the workbenches.",
    'clock-b': "A vast cathedral of a clockmaker's workshop: in the middle an old grandmother clock with a wrinkled human face and folded arms, shelves of hundreds of clocks rising to both sides, a cuckoo courier flying out with a parcel, wind-up toys marching across a long wooden bench scattered with cogs.",
    'moth-a': "Inside an enormous old wardrobe as big as a theatre: velvet curtains and hanging coats tower on both sides, one bare glowing light bulb hangs in the middle, and a big fluffy moth queen with patterned wings spread wide and a kind face hovers before it, surrounded by hundreds of small fluffy moths, buttons and spools of thread on the floor.",
    'moth-b': "A moonlit attic ballroom lit by a grand old chandelier covered in glowing bulbs, hundreds of fluffy moth people with feathery antennae dancing in tiny coats and dresses, holes nibbled in giant velvet drapes letting in shafts of light, trunks of old clothes at both sides.",
}
if __name__ == '__main__': print(json.dumps({k: f"{v} {PLACES[k.split('-')[0]]} {STYLE}" for k, v in MATS.items()}))
