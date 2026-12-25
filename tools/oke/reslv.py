import re,sys
p,sep=sys.argv[1],sys.argv[2].encode().decode('unicode_escape')
s=open(p).read()
s,n=re.subn(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n',lambda m:m[1].rstrip('\n')+sep+m[2],s,flags=re.S); print('resolved',n); open(p,'w').write(s)
