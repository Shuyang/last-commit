import json, numpy as np, wave, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
SR=44100
import sys
P=sys.argv[1] if len(sys.argv)>1 else ''
names=['walk-grass','run-grass','walk-path','run-path','door-rv','door-glass','door-metal','locked','ladder','birds','ambient-morning']
fig,axs=plt.subplots(len(names),1,figsize=(11,2.1*len(names)))
allc=[]
for ax,n in zip(axs,names):
    d=np.array(json.load(open(f'snd-{P}{n}.json')),dtype=np.float32)
    Pxx,fr,tt,im=ax.specgram(d+1e-9,NFFT=1024,Fs=SR,noverlap=768,cmap='magma')
    top=10*np.log10(Pxx.max()); im.set_clim(top-55,top)
    ax.text(0.99,0.85,f'rms {np.sqrt((d**2).mean()):.4f} peak {np.abs(d).max():.3f}',transform=ax.transAxes,ha='right',fontsize=7,color='w')
    ax.set_ylim(0,8000); ax.set_title(n,fontsize=9,loc='left'); ax.tick_params(labelsize=7)
    if n!='ambient-morning': allc+= [d, np.zeros(int(SR*0.4),np.float32)]
    # onsets in bird band for ambient
    if n=='ambient-morning':
        f=np.fft.rfftfreq(2048,1/SR); ev=[]
        for i in range(0,len(d)-2048,1024):
            S=np.abs(np.fft.rfft(d[i:i+2048]*np.hanning(2048)))
            ev.append(S[(f>2000)&(f<6000)].sum()/max(S[(f<2000)].sum(),1e-9))
        ev=np.array(ev); hot=np.where(ev>3*np.median(ev))[0]*1024/SR
        groups=[]; 
        for t in hot:
            if not groups or t-groups[-1]>0.8: groups.append(t)
        print('bird events in 20s ambient at', [round(t,1) for t in groups])
plt.tight_layout(); plt.savefig(f'spec{P}.png',dpi=70)
a=np.concatenate(allc); a=a/max(np.abs(a).max(),1e-6)*0.8
w=wave.open('/tmp/pw/sfx-sampler.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype('<i2').tobytes()); w.close()
