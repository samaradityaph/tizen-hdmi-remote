# Zips app/ into HdmiRemote.wgt (the package to sign and install on the TV).
import os, zipfile
with zipfile.ZipFile('HdmiRemote.wgt', 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk('app'):
        for f in files:
            p = os.path.join(root, f)
            z.write(p, os.path.relpath(p, 'app').replace(os.sep, '/'))
print('HdmiRemote.wgt written')
