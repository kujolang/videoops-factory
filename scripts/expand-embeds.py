"""Compatibility for the pinned Linux source on Ubuntu 24.04 with Clang 18."""
from pathlib import Path
import re

for file in [*Path('src/linux').rglob('*'), *Path('pkg/ui/linux').glob('*')]:
    if file.suffix not in ('.h', '.c'):
        continue
    text = file.read_text()

    def expand(match):
        data = (file.parent / match[1]).read_bytes()
        return ','.join(map(str, data)) + (',' if match[2] else '')

    changed = re.sub(r'^#embed "([\w.-]+\.inc)"( suffix\(,\))?$', expand, text, flags=re.M)
    # libavformat 60 uses the pre-const write_packet signature.
    changed = changed.replace('send_bytes(void *opaque, const uint8_t *data',
                              'send_bytes(void *opaque, uint8_t *data')
    if changed != text:
        file.write_text(changed)
