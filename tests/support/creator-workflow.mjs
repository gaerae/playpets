// Runs the creator skill's offline helper (scripts/creator-workflow.py) and reads the ZIPs it
// writes, and the pose and walk batches the packing tests draw. Shared by creator-workflow,
// creator-poses and creator-walks, which are three files so the test runner can run their slow
// image work side by side.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

export const python = process.env.PLAYPETS_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

export function run(...args) {
  return spawnSync(python, ['scripts/creator-workflow.py', ...args], { encoding: 'utf8' });
}

// The entries of a stored (uncompressed) ZIP, by name.
export function entries(bytes) {
  const result = {};
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50;) {
    assert.equal(bytes.readUInt16LE(at + 8), 0);
    const size = bytes.readUInt32LE(at + 18),
      n = bytes.readUInt16LE(at + 26),
      extra = bytes.readUInt16LE(at + 28);
    const start = at + 30 + n + extra;
    result[bytes.toString('utf8', at + 30, at + 30 + n)] = bytes.subarray(start, start + size);
    at = start + size;
  }
  return result;
}

// A pose batch for the tests: a 40×80 figure standing with its feet at (192, 460) in tiles 0–5 and
// 7 of each 384×512 tile, so tile 7 sets the scale to the sheet's idle height. The plant batch
// also has a pot on the ground beside the feet, which only a `feet` list in points.json corrects.
export const POSE_FIXTURE = `from PIL import Image,ImageDraw
import sys,json
from pathlib import Path
root=Path(sys.argv[1])
for outfit in ('base','winter'):
 (root/outfit).mkdir(parents=True)
 for batch in ('dig','plant','discover','fish'):
  im=Image.new('RGBA',(1536,1024)); d=ImageDraw.Draw(im)
  for col in (0,1,2,3,4,5,7):
   x=(col%4)*384+172; y=(col//4)*512+380
   for line in range(80):
    d.line((x,y+line,x+39,y+line),fill=(60+line,110+col,150,255))
   if batch=='plant' and col<6:
    d.rectangle((x+42,y+64,x+56,y+79),fill=(150,90,40,255))
  im.save(root/outfit/f'{batch}.png')
 tile=lambda i,dx,dy:[(i%4)*384+192+dx,(i//4)*512+460+dy]
 (root/outfit/'points.json').write_text(json.dumps({
  'dig':{'ground':tile(2,50,0)},
  'plant':{'ground':tile(3,40,0),'feet':[tile(i,0,0) for i in range(6)]},
  'fish':{'tips':[tile(i,60,-90) for i in range(6)]}}))
`;
export const pngSize = bytes => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

// Walk and run batches for the tests, in DIR/<outfit>/ for each comma-separated outfit. A walk
// toward or away is eight figures standing at (192, 460) of their 384×512 tiles, 79–81 px tall (the
// art's own bob), the body set off to the right of the feet so only a feet-centred packer puts the
// feet at x 96. A run is eight 76 px figures with the torso centred on x 192 and the feet ahead of
// it; tiles 3 and 7 are in flight, 10 px above their row's ground, and tiles 0 and 4 reach widest.
export const WALK_FIXTURE = `from PIL import Image,ImageDraw
import sys
from pathlib import Path
root=Path(sys.argv[1])
for outfit in sys.argv[2].split(','):
 (root/outfit).mkdir(parents=True,exist_ok=True)
 for clip in ('walk-front','walk-back'):
  im=Image.new('RGBA',(1536,1024)); d=ImageDraw.Draw(im)
  for i,h in enumerate((80,79,81,80,80,79,81,80)):
   x=(i%4)*384+192; y=(i//4)*512+460
   d.rectangle((x-10,y-h,x+29,y-11),fill=(70,110,150,255))
   d.rectangle((x-16,y-10,x+15,y-1),fill=(40,60,90+i,255))
  im.save(root/outfit/f'{clip}.png')
 for clip in ('run-right','run-left'):
  im=Image.new('RGBA',(1536,1024)); d=ImageDraw.Draw(im)
  for i in range(8):
   x=(i%4)*384+192; y=(i//4)*512+460-(10 if i%4==3 else 0); w=40 if i%4==0 else 20
   d.rectangle((x-15,y-76,x+14,y-11),fill=(150,90,60,255))
   d.rectangle((x-5,y-10,x-6+w,y-1),fill=(90,50,30+i,255))
  im.save(root/outfit/f'{clip}.png')
`;
export const WALKS = ['walk-front', 'walk-back', 'run-right', 'run-left'];
export function py(code, ...args) {
  const result = spawnSync(python, ['-c', code, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
