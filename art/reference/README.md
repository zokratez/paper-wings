# Wetland look reference

`crane-clip.mov` is the supplied color, light, water, and mood reference.
The six frames are evenly spaced through its 17.933-second duration at roughly
2.562, 5.124, 7.686, 10.248, 12.810, and 15.371 seconds.

The dominant sampled colors used to calibrate `wetland_dawn.json` include:

- Luminous water: `#4BACB9`, `#4AABB8`, `#4B96A1`
- Teal sky: `#4094B0`, `#217A9C`
- Orange cloud light: `#C78E50`, `#CE8A47`
- Deep reflected water: `#135B6F`, `#143C47`

`art/concepts/wetland-dawn.png` remains the composition reference. The runtime
backplate and alpha-masked panorama layers are generated from its original
pixels by `scripts/slice-painted-worlds.py`.
