"""Usage: python tools/make_qr.py https://your-real-address.example/
Writes assets/qr-store-a.svg and assets/qr-store-b.svg. Needs: pip install segno"""
import sys, segno
base = sys.argv[1].rstrip('/') + '/'
for s in 'ab':
    segno.make(base + f'store-{s}/', error='h').save(f'assets/qr-store-{s}.svg', scale=8, border=3)
    print(f'wrote assets/qr-store-{s}.svg for {base}store-{s}/')
