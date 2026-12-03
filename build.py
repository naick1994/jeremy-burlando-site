"""Assemble pages: src/head.html + src/pages/<name>.html + src/foot.html -> <name>.html
Each page file starts with two lines:  TITLE: ...  /  DESC: ...  then the <main> markup."""
import pathlib
root = pathlib.Path(__file__).parent
head = (root/'src/head.html').read_text(); foot = (root/'src/foot.html').read_text()
for p in sorted((root/'src/pages').glob('*.html')):
    lines = p.read_text().split('\n')
    title = lines[0].removeprefix('TITLE:').strip(); desc = lines[1].removeprefix('DESC:').strip()
    body = '\n'.join(lines[2:])
    (root/p.name).write_text(head.replace('__TITLE__', title).replace('__DESC__', desc) + body + '\n' + foot)
    print('built', p.name)
