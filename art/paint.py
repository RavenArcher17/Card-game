"""Paints the card art with Z-Image-Turbo (Apache-2.0), a free image model that runs on an ordinary computer.
Needs: pip install torch diffusers transformers accelerate, and the model from huggingface.co/Tongyi-MAI/Z-Image-Turbo.
    python paint.py MODEL_FOLDER WORK_FOLDER [card ids...]     (SEED=8 for another try, W and H for size, STEPS)
Writes WORK_FOLDER/png/<id>.png and <id>-night.png. Pictures that are already there are skipped."""
import glob, os, sys, time
import torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prompts import CARDS, MOTH, NIGHT, PLACES, STYLE
from prompts_more import MORE

model, work, only = sys.argv[1], sys.argv[2], sys.argv[3:]
W, H, STEPS, SEED = (int(os.environ.get(k, d)) for k, d in (('W', 688), ('H', 672), ('STEPS', 4), ('SEED', 7)))
os.makedirs(f'{work}/txt', exist_ok=True); os.makedirs(f'{work}/png', exist_ok=True)

fam, jobs = 'lamp', []
FIRST = {'snoring-moon': 'sleep', 'grandmother-clock': 'clock', 'moth-mother': 'moth', 'paper-boy': 'any'}
def everything(): # CARDS is in family order
    global fam
    for id, what in CARDS.items(): fam = FIRST.get(id, fam); yield id, what
    for fam, cards in MORE.items(): yield from cards.items()
for id, what in everything():
    for name, text in zip((id, id + '-night'), (what,) if isinstance(what, str) else what):
        if (not only or id in only or name in only) and not os.path.exists(f'{work}/png/{name}.png'):
            text = text.replace('A MOTH', 'A moth ' + MOTH + ',')
            if 'living ' in text: text = 'A whimsical anthropomorphic object character with a huge expressive face, big eyes, nose and mouth. ' + text
            jobs.append((name, f'{text} {NIGHT + " " if name != id else ""}{PLACES[fam]} {STYLE}'))
print(len(jobs), 'pictures to paint', flush=True)

def read(jobs): # the text model and the painting model don't fit in 16 GB together, so read every description first
    from transformers import AutoModelForCausalLM, AutoTokenizer
    tk = AutoTokenizer.from_pretrained(model + '/tokenizer'); m = AutoModelForCausalLM.from_pretrained(model + '/text_encoder', dtype=torch.bfloat16).model.eval()
    for name, text in jobs:
        s = tk.apply_chat_template([{'role': 'user', 'content': text}], tokenize=False, add_generation_prompt=True, enable_thinking=True)
        t = tk([s], max_length=512, truncation=True, return_tensors='pt'); assert t.input_ids.shape[1] > 50, 'the tokenizer files are missing'
        with torch.inference_mode(): e = m(**t, output_hidden_states=True).hidden_states[-2][0]
        torch.save(e.clone(), f'{work}/txt/{name}.pt')
unread = [j for j in jobs if not os.path.exists(f'{work}/txt/{j[0]}.pt')]
if unread: read(unread)

if jobs:
    from diffusers import AutoencoderKL, FlowMatchEulerDiscreteScheduler, ZImagePipeline, ZImageTransformer2DModel
    pipe = ZImagePipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(model + '/scheduler'), text_encoder=None, tokenizer=None,
        vae=AutoencoderKL.from_pretrained(model + '/vae', torch_dtype=torch.bfloat16), transformer=ZImageTransformer2DModel.from_pretrained(model + '/transformer', torch_dtype=torch.bfloat16))
    pipe.set_progress_bar_config(disable=True)
    for i, (name, _) in enumerate(jobs):
        if os.path.exists(f'{work}/STOP'): break # make this file to stop after the current picture
        t = time.time()
        im = pipe(prompt=None, prompt_embeds=[torch.load(f'{work}/txt/{name}.pt')], height=H, width=W, num_inference_steps=STEPS, guidance_scale=0.0, generator=torch.Generator().manual_seed(SEED)).images[0]
        im.save(f'{work}/png/{name}.tmp.png'); os.replace(f'{work}/png/{name}.tmp.png', f'{work}/png/{name}.png')
        print(f'{i + 1}/{len(jobs)} {name} {time.time() - t:.0f}s', flush=True)
