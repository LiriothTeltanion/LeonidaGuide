/* GLSL for the Leonida world. One look shared by every surface. */
export const COMMON = /* glsl */`
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec2 uC;uniform float uT,uMpp,uNight,uHs,uShadowOn,uWet;uniform vec3 uSun,uSunCol,uSky,uGroundAmb,uHaze;uniform vec3 uEye;
uniform sampler2D uTint;uniform mediump sampler2DArray uMat;uniform float uMatOn;uniform vec3 uAvg[17];uniform vec2 uCell[5];uniform vec4 uRect;uniform sampler2DShadow uShadow;uniform mat4 uShadowM;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.1));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
vec3 tintAt(vec2 w){vec2 q=(w-uRect.xy)/(uRect.zw-uRect.xy);vec2 e=smoothstep(vec2(0.),vec2(.085,.06),q)*smoothstep(vec2(0.),vec2(.085,.06),1.-q);vec3 t=texture(uTint,q).rgb;t.r=mix(1.,t.r,e.x*e.y);return t;}
float clouds(vec2 w){return mix(1.,.80+.20*smoothstep(.34,.62,fbm(w*.00042+uT*.006)),1.-uNight);}
vec3 aces(vec3 x){x*=.80;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 finish(vec3 c,vec3 p){float d=length(p.xz)/max(uEye.y+length(uEye.xz),1.);c=mix(c,uHaze,clamp((d-.55)*.34,0.,.42));c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,.97),0.);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.24);return vec4(c,1.);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
/* Photographic materials. The tile grows with the zoom so a texel always stays close to a pixel. */
// Compare each shadow tap against the receiver's plane. Fixed depth offsets detach
// shadows from small objects as the camera pulls back. This stays in shadow texels.
float shade(vec3 p){
 if(uShadowOn<.5) return 1.;
 vec3 q=(uShadowM*vec4(p,1.)).xyz*.5+.5;
 vec3 dx=dFdx(q),dy=dFdy(q);
 if(q.x<.01||q.y<.01||q.x>.99||q.y>.99||q.z>1.) return 1.;
 float determinant=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=abs(determinant)>1e-13 ? vec2(dx.z*dy.y-dy.z*dx.y,dy.z*dx.x-dx.z*dy.x)/determinant : vec2(0.);
 slope=clamp(slope,vec2(-3.),vec2(3.));
 float px=1./float(textureSize(uShadow,0).x);
 float bias=px*(.055+.84*(abs(slope.x)+abs(slope.y)));
 float sum=0.;
 for(int i=0;i<4;i++){
  vec2 d=(vec2(float(i&1),float(i>>1))-.5)*px*1.32;
  sum+=texture(uShadow,vec3(q.xy+d,q.z+dot(d,slope)-bias));
 }
 vec2 edge=smoothstep(vec2(0.),vec2(.06),min(q.xy,1.-q.xy));
 return mix(1.,sum*.25,edge.x*edge.y);
}
vec3 matA(vec2 w,float l,float per){vec2 p=w/per,q=mat2(.8,.6,-.6,.8)*p*.83+vec2(.37,.11);return mix(texture(uMat,vec3(p,l)).rgb,texture(uMat,vec3(q,l)).rgb,smoothstep(.36,.64,vn(p*1.3+l*3.1)));}
vec3 matl(vec2 w,float l,float base){float z=max(0.,log2(uMpp*(l>3.5&&l<9.5&&l!=7.?95.:300.)/base)),i=floor(z);vec3 a=matA(w,l,base*exp2(i));float f=smoothstep(.55,1.,z-i);if(f>.001)a=mix(a,matA(w,l,base*exp2(i+1.)),f);return pow(a,vec3(2.2));}
vec3 matAvg(float l){return uAvg[int(l+.5)]+.004;}
/* art-directed colour carried by real detail: k = how much of the photograph's own colour stays */
vec3 skin(vec3 base,vec3 t,float l,float k){vec3 m=matAvg(l);float y=dot(t,vec3(.3,.6,.1))/dot(m,vec3(.3,.6,.1));vec3 r=mix(vec3(y),t/m,l<.5||l==3.||l==6.?.12:.45);return mix(base,mix(base*clamp(r,0.,3.),t,k*.8),uMatOn);}
vec3 relief(vec3 p,vec3 n,float h,float amt){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*amt*uMpp*uMatOn;vec3 q=abs(d)*n-g;return dot(q,q)>1e-12?normalize(q):n;}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
#define HEX(r,g,b) lin(vec3(float(r),float(g),float(b))/255.)
vec3 lit(vec3 a,vec3 n,float sh){float d=max(dot(n,uSun),0.);return a*(uSunCol*d*sh+mix(uGroundAmb,uSky,n.y*.5+.5));}
vec3 water(vec2 w,vec3 p,float dist,float lake,float calm){
 float t=uT;vec2 g=vec2(0.);float amp=1.;
 for(int i=0;i<3;i++){float f=i==0?.018:i==1?.071:.24;float k=clamp(1.-uMpp*f*1.8,0.,1.);if(k<=0.)continue;vec2 q=w*f+vec2(t*(.11+.05*float(i)),-t*.08)*(1.+float(i));float e=.35;float a=vn(q),b=vn(q+vec2(e,0.)),c=vn(q+vec2(0.,e));g+=vec2(a-b,a-c)*k*amp*(i==0?.35:.55);amp*=.8;}
 float wv=0.;if(uMatOn>.5){float per=max(26.,uMpp*620.);per=26.*exp2(floor(log2(per/26.)+.5));vec2 q=w/per;wv=(texture(uMat,vec3(q+vec2(t*.010,-t*.006),10.)).g+texture(uMat,vec3(mat2(.6,.8,-.8,.6)*q*1.37-vec2(t*.007,t*.009),10.)).g)-2.*textureLod(uMat,vec3(.5,.5,10.),9.).g;}
 vec3 n=normalize(vec3(g.x,1.6,-g.y));n=relief(p,n,wv,1.6);vec3 v=normalize(uEye-p);
 float bar=fbm(w*.0045)*.6+fbm(w*.021)*.4;float dd=dist*(.55+bar*1.1);
 vec3 deep=HEX(16,58,96),mid=HEX(26,104,128),shal=HEX(92,178,172),sand=HEX(204,204,178);
 vec3 c=mix(mid,deep,1.-exp(-dd/620.));c=mix(shal,c,1.-exp(-dd/95.));c=mix(sand,c,1.-exp(-dd/13.));
 c=mix(c,mix(HEX(26,72,72),HEX(58,104,88),bar),lake);c*=1.+wv*(.55+.9*exp(-dd/140.));
 c=mix(c,mix(mix(HEX(58,104,84),HEX(26,70,66),1.-exp(-dd/160.)),HEX(24,62,72),1.-exp(-dd/900.)),calm*(1.-lake)*.88);
 float ca=pow(1.-abs(sin(vn(w*.11+t*.22)*6.3+t*.4)),5.)*exp(-dd/70.)*clamp(1.4-uMpp,0.,1.)*(1.-lake)*(1.-calm);c+=ca*.16;
 float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 sky=mix(uSky*1.5,uHaze,.45);
 c=c*(uSunCol*.62*max(uSun.y,.05)+uSky*.75)+vec3(0.);c=mix(c,sky,fr*.75);
 vec3 h=normalize(v+uSun);float sp=pow(max(dot(n,h),0.),mix(240.,60.,clamp(uMpp*.4,0.,1.)));c+=uSunCol*sp*(1.1+uNight*.4);
 float edge=(1.-lake)*(1.-.85*calm)*clamp(2.6-uMpp*.9,0.,1.);float sw=sin(dist*.42-t*1.15+vn(w*.05)*5.)*.5+.5;
 float fo=smoothstep(.74,.98,sw*(.5+.7*vn(w*.35+t*.2)))*exp(-dist/20.)+smoothstep(7.,0.,dist-2.5*vn(w*.2+t*.3))*.55;c=mix(c,vec3(.95,.99,1.)*(uSunCol*.45+uSky*.9),clamp(fo,0.,.9)*edge);
 return c*mix(1.,clouds(w),.5);}
`;
/* vertex stages cannot use screen derivatives, so they stop before the materials */
const VERT = COMMON.slice(0, COMMON.indexOf('/* Photographic'));
export const SEA_V = VERT + `in vec3 position;out vec3 vP;out vec2 vW;uniform mat4 uVP;uniform float uR;void main(){vP=vec3(position.x*uR,0.,position.y*uR);vW=uC+vec2(vP.x,-vP.z);gl_Position=uVP*vec4(vP,1.);}`;
export const SEA_F = COMMON + `in vec3 vP;in vec2 vW;out vec4 o;void main(){vec3 t=tintAt(vW);float d=t.r;d=d*d*1600.;o=finish(water(vW,vP,d,0.,smoothstep(.66,.94,t.b)),vP);}`;
export const LAND_V = VERT + `in vec2 aP;in float aK;out vec3 vP;out vec2 vW;flat out int vK;uniform mat4 uVP;void main(){vW=aP*.5;vP=vec3(vW.x-uC.x,0.,uC.y-vW.y);vK=int(aK+.5);gl_Position=uVP*vec4(vP,1.);}`;
export const LAND_F = COMMON + `in vec3 vP;in vec2 vW;flat in int vK;out vec4 o;
void main(){vec3 t=tintAt(vW);float near=clamp(1.25-uMpp*.55,0.,1.);float n1=fbm(vW*.0062),n2=fbm(vW*.043),n3=mix(.5,vn(vW*.55)*.6+vn(vW*2.1)*.4,near);
 if(vK==8){o=finish(water(vW,vP,60.,1.,0.),vP);return;}
 float far=smoothstep(1.6,5.,uMpp);vec3 up=vec3(0.,1.,0.);float hh=.5,amt=1.;
 vec3 grass=mix(HEX(92,102,66),HEX(136,132,92),n1*.75+n2*.35);grass*=mix(.82+.36*n3,1.,uMatOn);grass=mix(grass,HEX(72,84,54),smoothstep(.48,.74,n2)*.55);
 float wild=smoothstep(.42,.66,n1*.6+n2*.5);
 vec3 tg=matl(vW,0.,16.),tb=matl(vW+31.,3.,170.);float cover=clamp(max(wild*.75,far*.8),0.,1.)*smoothstep(.55,2.2,uMpp);
 grass=mix(skin(grass,tg,0.,.08),skin(mix(grass*.78,HEX(66,80,50),.5),tb,3.,.12),cover*uMatOn);hh=mix(lum(tg)*2.,lum(tb)*4.,cover);
 vec3 urb=mix(HEX(156,146,128),HEX(108,114,78),smoothstep(.40,.56,n2*.72+n3*.28)*.86);float slab=smoothstep(.60,.64,fbm(vW*.02+31.));urb=mix(urb,HEX(118,117,114),slab*.7);urb=mix(urb,HEX(112,118,80),(1.-smoothstep(.22,.72,t.g))*.45*(1.-slab));
 if(uMatOn<.5){vec2 tl=abs(fract(vW/3.2)-.5);urb*=1.-.10*step(.47,max(tl.x,tl.y))*clamp(1.-uMpp*2.2,0.,1.);}
 float u=smoothstep(.10,.38,t.g);vec3 a=grass;
 if(u>.01){float sub=1.-smoothstep(.22,.72,t.g);float yard=smoothstep(.40,.56,n2*.72+n3*.28+sub*.13)*(1.-slab*(.75-.35*sub));vec3 tc=matl(vW,5.,12.8),tt=matl(vW,7.,14.);float dirt=smoothstep(.50,.72,vn(vW*.031+9.));
  vec3 hard=mix(skin(urb,tc,5.,.25),skin(HEX(160,144,120),tt,7.,.35),dirt*.55);vec3 soft=skin(urb,tg,0.,.08);vec3 q=mix(hard,soft,yard);a=mix(a,q,u);hh=mix(hh,mix(lum(tc),lum(tg)*2.,yard),u);}
 float wet=t.b*.85*(1.-u);if(wet>.01){vec3 tw=matl(vW,2.,90.);a=mix(a,skin(mix(HEX(66,88,56),HEX(108,114,70),n2),tw,2.,.40),wet);hh=mix(hh,lum(tw)*2.,wet);}
 if(vK==1){vec3 ts=matl(vW,1.,11.);float rip=sin(dot(vW,vec2(.9,.5))*2.2+vn(vW*.3)*5.)*near*.05*(1.-uMatOn);a=mix(HEX(224,206,174),HEX(204,182,148),n2)*(1.+rip+(n3-.5)*.14);a=skin(a,ts,1.,.12);a*=mix(1.,.80,smoothstep(.035,.0,t.r)*.8);hh=lum(ts);amt=2.2;}
 else if(vK==2){vec3 tw=matl(vW,2.,90.);float pool=smoothstep(.50,.58,fbm(vW*.017+4.));a=mix(HEX(62,84,52),HEX(114,118,68),n2)*mix(.78+.44*n3,1.,uMatOn);if(pool>.01)a=mix(a,HEX(44,96,96),pool*.85*(1.-.45*uMatOn));a=skin(a,tw,2.,.45);hh=lum(tw)*2.;}
 else if(vK==3){float mow=step(.5,fract(dot(vW,vec2(.05,.02))));a=mix(grass,skin(HEX(104,122,72),tg,0.,.08),u*.55+.2);a*=1.+(mow-.5)*.08*u*near;hh=lum(tg)*2.;}
 else if(vK==4){vec2 cell=floor(vW/170.);float an=h21(cell)*3.14;float cs=cos(an),sn=sin(an);vec2 fw=mat2(cs,-sn,sn,cs)*vW;float row=sin(dot(vW,vec2(cs,sn))*1.15);a=mix(HEX(152,140,84),HEX(108,122,70),h21(cell+3.))*(1.+row*.18*near*(1.-uMatOn));vec3 tf=matl(fw,6.,20.);a=skin(a,tf,6.,.35);vec2 ed=abs(fract(vW/170.)-.5);a=mix(a,skin(HEX(168,146,108),matl(vW,7.,14.),7.,.3),smoothstep(.484,.492,max(ed.x,ed.y))*.8);hh=lum(tf)*2.;}
 else if(vK==5){vec3 q=matl(vW,7.,14.);float gy=smoothstep(.40,.56,n2*.55+n3*.15+vn(vW*.021+5.)*.32);a=mix(skin(mix(HEX(170,157,130),HEX(148,137,110),n2),q,7.,.35),skin(HEX(108,116,76),tg,0.,.08),gy*.85);hh=mix(lum(q),lum(tg)*2.,gy);}
 else if(vK==6){vec3 q=matl(vW,4.,9.);a=skin(mix(HEX(132,130,124),HEX(112,112,110),n2)*mix(.92+.16*n3,1.,uMatOn),q,4.,.15);hh=lum(q);amt=.8;}
 else if(vK==7){vec3 q=matl(vW,5.,12.8);a=skin(mix(HEX(176,168,152),HEX(152,147,138),n2)*mix(.94+.12*n3,1.,uMatOn),q,5.,.15);hh=lum(q);amt=.8;}
 else if(vK==11){vec3 q=matl(vW,5.,12.8);a=skin(mix(HEX(188,178,158),HEX(168,158,140),n2),q,5.,.15);hh=lum(q);amt=.8;}
 else if(uMatOn>.5&&t.r<.05){vec3 q=matl(vW,11.,24.);float k=smoothstep(.05,.012,t.r)*(1.-u)*smoothstep(.45,.6,vn(vW*.02+2.));a=mix(a,skin(HEX(160,150,128),q,11.,.4),k);hh=mix(hh,lum(q),k);}
 vec3 n=relief(vP,up,hh,amt);float sh=shade(vP)*clouds(vW);vec3 c=lit(a,n,sh);c+=uNight*u*HEX(255,186,110)*.045*(1.+n2);o=finish(c,vP);}`;
export const ROAD_V = VERT + `in vec4 aP;in vec4 aM;in vec2 aL;out vec3 vP;out vec2 vW;out vec4 vR;flat out int vK;uniform mat4 uVP;uniform float uCase;
float wid(int k){return k==15?14.5:k==14?12.:k==13?9.4:k==12?7.2:k==11?4.:3.2;}
float mn(int k){return k==15?2.3:k==14?1.7:k==13?1.15:k==12?.62:k==10?.55:.36;}
void main(){vK=int(aM.y+.5);float hw=wid(vK)*.5,px=mn(vK)*uMpp;float f=clamp((k_dummy()),0.,0.);hw=max(hw,px);hw+=uCase*max(vK>=12?1.9:.5,uMpp*.7);
 vec2 n=aP.zw/8192.;float s=aM.x-1.;vec2 w=aP.xy*.5+n*s*hw;vec2 tdir=vec2(n.y,-n.x)*(aM.z-1.);w+=normalize(tdir+vec2(1e-6))*abs(aM.z-1.)*hw*.72;
 vW=w;vP=vec3(w.x-uC.x,0.,uC.y-w.y);vR=vec4(s*hw,aL.x*.25,aL.y*.25,hw);gl_Position=uVP*vec4(vP,1.);
 if((vK==11||vK==10)&&uMpp>9.)gl_Position=vec4(2.,2.,2.,1.);if(vK==12&&uMpp>14.)gl_Position=vec4(2.,2.,2.,1.);}`.replace('float f=clamp((k_dummy()),0.,0.);', '');
export const ROAD_F = COMMON + `in vec3 vP;in vec2 vW;in vec4 vR;flat in int vK;out vec4 o;uniform float uCase;uniform float uTraffic;
float ln(float x,float w){float a=fwidth(x)+.0001;return 1.-smoothstep(w,w+a,abs(x));}
void main(){float far=smoothstep(1.3,5.5,uMpp);float n=vn(vW*.8)*.5+vn(vW*.13)*.5;vec3 a;
 if(uCase>.5){vec3 curb=mix(HEX(170,165,154),HEX(152,147,138),n);vec3 fc=vK>=15?HEX(150,76,58):vK>=14?HEX(140,104,64):HEX(116,122,112);vec3 tc=matl(vW,5.,12.8);a=mix(skin(curb,tc,5.,.12),fc,far*.8);}
 else{a=mix(HEX(74,78,84),HEX(94,97,101),n);vec3 tr=matl(vW,4.,7.);a=skin(a,tr,4.,.10);float wear=exp(-pow((abs(fract(abs(vR.x)/3.4)-.5)-.24)*9.,2.));a*=1.+wear*.10*clamp(1.3-uMpp*2.,0.,1.)*uMatOn;if(vK==11)a=mix(HEX(158,150,136),HEX(178,170,152),n);if(vK==10)a=mix(HEX(120,108,96),HEX(100,90,80),step(.5,fract(vR.y*.8))*clamp(1.4-uMpp*2.,0.,1.));
  vec3 fc=vK>=15?HEX(255,176,120):vK>=14?HEX(255,218,150):vK>=13?HEX(246,238,214):HEX(222,222,208);
  float e=clamp(min(vR.y,vR.z)*.12-.9,0.,1.)*(1.-smoothstep(.35,.95,uMpp));
  if(vK>=12&&vK<=14){float half_=vR.w;a=mix(a,HEX(238,186,62),(ln(abs(vR.x)-.22,.07))*e*step(12.5,float(vK)));a=mix(a,HEX(236,236,228),ln(abs(vR.x)-half_+.55,.07)*e*.8);
   if(vK==14)a=mix(a,HEX(236,236,228),ln(abs(vR.x)-half_*.5,.07)*step(.55,fract(vR.y/9.))*e);}
  if(vK==15){float half_=vR.w;a=mix(a,HEX(240,240,234),ln(abs(vR.x)-half_+1.4,.09)*e);a=mix(a,HEX(240,240,234),ln(abs(vR.x)-half_*.29,.08)*step(.6,fract(vR.y/12.))*e);}
  a=mix(a,fc,far);}
 float sh=shade(vP)*clouds(vW);
 // Keep the curb distinct from the carriageway in the shadows between buildings.
 vec3 c=lit(a,vec3(0.,1.,0.),sh)+a*uSky*(1.-sh)*(.28+.32*uCase);
 if(uCase<.5&&vK>=12){float lamp=exp(-pow(abs(fract(vR.y/34.)-.5)*34./9.,2.));c+=uNight*HEX(255,196,128)*mix(.10+.34*lamp,.42,smoothstep(.8,3.,uMpp))*(vK>=14?1.5:vK==13?1.05:.5);
  if(uTraffic>.5&&vK>=13&&uMpp<2.4){float s=sign(vR.x);float lane=vK==15?floor(abs(vR.x)/vR.w*2.4):floor(abs(vR.x)/vR.w*1.2);float v=(vK==15?24.:vK==14?14.:10.)*(1.-.12*lane);float gap=vK==15?46.:38.;float u=(vR.y*s-uT*v)/gap+h21(vec2(lane,s*3.+7.))*9.;float id=floor(u);float x=(fract(u)-.5)*gap;float lw=vR.w/(vK==15?2.4:1.2);float y=abs(vR.x)-(lane+.5)*lw;float r=h21(vec2(id,lane*7.+s*13.+float(vK)));
   float ends=step(7.,vR.y)*step(7.,vR.z);float sc=max(1.,uMpp*1.35);float car=step(r,.52)*ends*step(abs(x),2.25*sc)*step(abs(y),.95*sc);
   if(car>.5){vec3 pc=r<.09?HEX(232,64,76):r<.17?HEX(40,196,196):r<.25?HEX(252,196,70):r<.36?HEX(236,238,242):r<.45?HEX(44,50,60):HEX(236,120,176);float glass=step(abs(x+.3),1.05)*step(abs(y),.75);c=lit(mix(pc,HEX(28,42,54),glass*.8*step(uMpp,.7)),vec3(0.,1.,0.),sh)*1.12;}
   float head=step(r,.52)*ends*uNight;c+=head*(exp(-pow((x-2.6)/(1.3*sc),2.)-pow(y/(1.*sc),2.))*HEX(255,240,206)*2.4+exp(-pow((x+2.4)/(1.*sc),2.)-pow(y/(1.*sc),2.))*HEX(255,40,40)*1.8);}}
 o=finish(c,vP);}`;
export const CITY_V = VERT + `in vec2 aP;in vec2 aH;in vec4 aN;in float aL;in vec4 aI;out vec3 vP;out vec2 vW;out vec3 vN;out vec4 vU;flat out vec4 vI;uniform mat4 uVP;
void main(){
 vW=aP*.5;
 // Give all parts of a building the same scale in both colour and shadow passes.
 // Short blocks retain readable floors at street zoom. A soft height limit keeps
 // taller roofs below the camera even at the steepest supported angle.
 float scale=uHs;
 if(dot(uEye.xz,uEye.xz)>1.){
  float ratio=aH.y*.1/max(.70*uEye.y,1.);
  float squared=ratio*ratio;
  scale=mix(inversesqrt(sqrt(1.+squared*squared)),uHs,.18);
 }
 vP=vec3(vW.x-uC.x,aH.x*.1*scale,uC.y-vW.y);
 vN=normalize(vec3(aN.x,aN.z,-aN.y));
 float cap=aH.y+(aI.z>.5?aI.w:0.);
 vU=vec4(aL*.1,aH.x*.1,cap*.1,aN.w);
 vI=aI;
 gl_Position=uVP*vec4(vP,1.);
}`;
export const CITY_F = COMMON + `in vec3 vP;in vec2 vW;in vec3 vN;in vec4 vU;flat in vec4 vI;out vec4 o;
vec3 pick(float s,int st){float i=floor(s*7.99);
 if(st==4){return i<1.?HEX(255,190,200):i<2.?HEX(176,230,214):i<3.?HEX(255,214,170):i<4.?HEX(250,246,236):i<5.?HEX(178,218,240):i<6.?HEX(255,232,180):i<7.?HEX(244,168,176):HEX(214,198,236);}
 if(st==0){return i<1.?HEX(244,232,212):i<2.?HEX(236,206,176):i<3.?HEX(200,220,214):i<4.?HEX(250,246,238):i<5.?HEX(240,222,170):i<6.?HEX(214,196,180):i<7.?HEX(232,180,160):HEX(190,206,220);}
 if(st==3){return i<2.?HEX(92,148,170):i<4.?HEX(70,112,146):i<6.?HEX(150,186,194):HEX(196,206,204);}
 return i<1.?HEX(226,216,198):i<2.?HEX(204,190,168):i<3.?HEX(238,232,220):i<4.?HEX(196,200,198):i<5.?HEX(222,188,158):i<6.?HEX(176,172,166):i<7.?HEX(232,212,180):HEX(210,218,214);}
// Small-scale roof materials in the same city draw and depth passes as the facade.
// Features fade before they become subpixel patterns on the district view.
float band(float d,float w){
 float aa=max(.0001,fwidth(d)*.6);
 return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,w/aa);
}
vec3 equipment(int kind,vec3 n,float sh,float sd){
 vec3 a=HEX(189,193,190),e=vec3(0.);
 if(kind==5){
  if(!gl_FrontFacing) n=-n;
  a=mix(HEX(103,111,115),HEX(240,231,205),1.-smoothstep(.16,.52,vU.z-vU.y));
 }else if(n.y>.95){
  vec2 uv=vU.xw;
  float rim=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  float trim=band(rim,.055);
  if(kind==2){
   // Twin fan grilles inside a pale metal casing.
   vec2 rotor=fract(uv*vec2(2.,1.))-.5;
   float r=length(rotor);
   float grille=1.-smoothstep(.30,.40,r);
   vec3 steel=mix(HEX(40,61,71),HEX(131,151,149),band(r,.085)+band(r-.26,.025));
   a=mix(a,steel,grille);
  }else if(kind==6){
   float deck=1.-smoothstep(.10,.13,rim);
   float wave=vn(vW*1.8+uT*.08);
   a=mix(mix(HEX(16,134,156),HEX(54,205,201),wave),HEX(197,164,128),deck);
   e+=HEX(24,188,210)*(.12+uNight*.44)*(1.-deck);
  }else if(kind==3||kind==4){
   vec2 rows=uv*(kind==3?vec2(4.,2.):vec2(7.,3.));
   vec2 grid=abs(fract(rows+.5)-.5);
   float seam=max(band(grid.x,.045),band(grid.y,.045));
   a=kind==3?mix(HEX(32,99,118),HEX(110,183,192),uv.y):mix(HEX(17,40,68),HEX(46,88,121),uv.y);
   a=mix(a,HEX(168,187,192),seam*.70);
   e+=kind==3 ? uSky*.16+HEX(253,192,102)*uNight*.48 : uSky*.05;
  }else{
   a=mix(HEX(125,138,141),HEX(184,186,178),sd);
  }
  a=mix(a,HEX(233,226,210),trim);
 }else{
  float z=vU.z-vU.y;
  a=mix(HEX(49,71,87),HEX(112,135,141),sd);
  if(kind==1){
   float louvre=band((fract(z/.73)-.5)*.73,.12);
   a*=.68+.5*louvre;
   e+=HEX(255,188,106)*band(z-.65,.16)*uNight*.55;
  }
  a=mix(a,HEX(224,219,203),1.-smoothstep(.18,.48,z));
 }
 return lit(a,n,sh)+e;
}
void main(){int st=int(vI.x+.5);float sd=vI.y/255.;vec3 n=normalize(vN);vec3 a=pick(sd,st);vec3 e=vec3(0.);float sp=0.;float up=vU.y,H=vU.z;
 float sh=shade(vP+n*.055)*clouds(vW);
 if(vI.z>.5){o=finish(equipment(int(vI.z+.5),n,sh,sd),vP);return;}
 if(n.y>.95){
  float r=vn(vW*.14)*.55+vn(vW*.6)*.45;
  a=st==3?mix(HEX(139,157,162),HEX(103,121,129),r):st==4?mix(HEX(208,195,173),HEX(159,149,144),r):mix(HEX(175,172,165),HEX(134,137,134),r);
  vec3 tr=matl(vW+sd*97.,8.,22.);
  a=skin(a,tr,8.,.16);
  // A roof membrane should not acquire black facets from a high-DPI texture gradient.
  n=normalize(mix(n,relief(vP,n,lum(tr),.58),.31));
  float kf=fract(sd*7.31+float(st)*.37);
  a*=kf<.28?vec3(.62,.67,.69):kf<.5?vec3(.93,.81,.72):kf<.66?vec3(.74,.61,.55):vec3(.98);
  vec2 seam=abs(fract(vW/4.8)-.5)*4.8;
  a*=1.-.17*max(band(seam.x,.07),band(seam.y,.07));
 }
 else if(vU.w>.5){float i=floor(fract(sd*13.7)*4.);a=i<1.?HEX(206,112,78):i<2.?HEX(226,150,108):i<3.?HEX(168,162,156):HEX(238,234,226);float til=sin(dot(vW,vec2(1.7,.6))*3.)*.06*clamp(1.-uMpp*2.,0.,1.)*(1.-uMatOn);a*=1.+til;{vec2 hd=normalize(n.xz+vec2(1e-5));vec2 q=vec2(dot(vP.xz+vec2(uC.x,-uC.y),vec2(-hd.y,hd.x)),dot(vP.xz+vec2(uC.x,-uC.y),hd)*1.08);vec3 tr=matl(q,9.,7.);a=skin(a,tr,9.,i<2.?.30:.06);n=relief(vP,n,lum(tr),1.6);}}
 else if(uMatOn>.5){
  float ks=h21(vec2(floor(sd*255.+.5)*1.37+3.,float(st)*7.3+1.));int k=H>55.&&st!=4&&st!=0?(ks<.18?0:ks<.80?1:4):st==3?(ks<.34?0:ks<.66?1:4):st==4?(H>55.?(ks<.24?0:ks<.62?1:ks<.80?4:2):(ks<.56?2:ks<.86?0:3)):st==0?3:(ks<.30?4:ks<.42?1:3);
  vec2 cell=uCell[k];float cw=k==1?2.7:k==0?4.2:3.3,fh=st==0?3.2:3.5;vec2 q=vec2(vU.x/cw,up/fh),uv=vec2((q.x+floor(sd*61.))/cell.x,(floor(sd*37.)-q.y)/cell.y);
  vec3 tx=pow(texture(uMat,vec3(uv,float(k+12))).rgb,vec3(2.2)),m=matAvg(float(k+12));float y=lum(tx),aa=clamp(1.7-max(fwidth(q.x),fwidth(q.y))*1.7,0.,1.);
  float glass=k==1?1.-smoothstep(.10,.30,y):1.-smoothstep(.055,.17,y);glass=mix(k==1?.8:.34,glass,aa);
  vec3 tone=k==1?mix(vec3(.76,1.04,1.18),vec3(1.06,1.02,.94),fract(sd*9.3)):mix(vec3(1.),mix(a/max(lum(a),.05),vec3(1.),.35)*mix(.86,1.12,fract(sd*5.7)),k==2?.55:.38);
  if(k==4){tx=mix(vec3(lum(tx)),tx,.30)*vec3(1.22,1.25,1.27);m=mix(vec3(lum(m)),m,.30)*vec3(1.22,1.25,1.27);}a=tx*tone;vec3 cop=m*tone*(k==1?2.4:1.5);a=mix(a,cop,smoothstep(H-1.1,H-.9,up));glass*=1.-smoothstep(H-1.1,H-.9,up);
  n=normalize(mix(n,relief(vP,n,y*3.,(k==1?.12:.30)*aa),.58));
  vec3 v=normalize(uEye-vP),r=reflect(-v,n);vec3 env=mix(uHaze*1.05,uSky*1.8,clamp(r.y*1.4+.25,0.,1.));float fr=.10+.90*pow(1.-max(dot(n,v),0.),4.);
  float glint=pow(max(dot(normalize(v+uSun),n),0.),90.)*sh;sp=glass*(k==1?.85:.45);
  vec2 id=floor(vec2(uv.x*cell.x,uv.y*cell.y));float onn=step(h21(id+sd*131.),st==3?.30:st==4?.42:.30);vec3 lamp=mix(HEX(255,196,120),mix(HEX(255,236,200),HEX(150,214,255),step(.86,h21(id+9.))),h21(id+4.));e=lamp*glass*mix(.36,onn,aa)*uNight*1.3*(.6+.8*fract(h21(id+2.)*3.));
  if(st==3){
   // Reflect a soft horizon in the curtain wall. Keep it anchored to each facade
   // as the marker camera rotates, and give each tower a stable glass tint.
   float level=clamp(up/H,0.,1.);
   float side=dot(vN.xz,vec2(.77,-.64));
   float bay=vU.x*.045+side*1.9+sd*9.;
   float skyline=.21+.36*h21(vec2(floor(bay),sd));
   float reflectance=smoothstep(skyline-.18,skyline+.14,level);
   float family=fract(sd*12.71);
   vec3 tint=family<.22?vec3(.56,1.,1.21):family<.48?vec3(.45,.81,1.21):
             family<.69?vec3(.52,1.08,1.):family<.86?vec3(.88,.83,1.05):vec3(1.24,.93,.72);
   float pane=k==1?.95:.57*glass;
   a*=mix(vec3(1.),tint*(.51+.41*reflectance+.33*level),pane);
   env*=mix(vec3(1.),tint*(.34+.76*reflectance),pane);
   sp*=.68+.36*reflectance;
   // Shade a few window bays as a group to break up very wide repetitive facades.
   float blinds=h21(vec2(floor(q.x*.42),floor(q.y*.5)+sd*101.));
   float visible=1.-smoothstep(.65,2.7,uMpp);
   a*=1.+(blinds-.5)*glass*.38*visible;
   e*=.74;
  }
  e+=env*sp*(fr+.10)*(.6+.4*sh)+uSunCol*glint*glass*.8;a=mix(a,m*tone,.18*(1.-aa));
  if(uNight>.1&&st==4){vec3 neon=sd<.33?HEX(255,40,150):sd<.66?HEX(20,230,240):HEX(255,120,40);e+=neon*smoothstep(H-1.,H-.7,up)*uNight*2.2;}
  if(uNight>.1&&st==3)e+=mix(HEX(60,180,255),HEX(255,70,170),step(.5,sd))*smoothstep(H-1.6,H-1.,up)*uNight*2.;
  a*=mix(.62,1.,smoothstep(0.,7.,up));}
 else{float fl=st==3?3.8:3.3,cw=st==3?3.1:st==4?3.2:st==2?4.6:2.9;float fx=vU.x/cw,fy=up/fl;vec2 g=vec2(fract(fx),fract(fy));vec2 id=vec2(floor(fx),floor(fy));float aa=clamp(1.55-max(fwidth(fx),fwidth(fy))*2.5,0.,1.);
  vec2 lo=st==3?vec2(.06,.16):st==4?vec2(.10,.30):vec2(.24,.30),hi=st==3?vec2(.93,.95):st==4?vec2(.90,.80):vec2(.76,.78);float win=step(lo.x,g.x)*step(g.x,hi.x)*step(lo.y,g.y)*step(g.y,hi.y);
  win*=step(fy+.35,H/fl)*(st==0?step(id.y,1.5):1.);float cov=(hi.x-lo.x)*(hi.y-lo.y)*(st==0?.7:1.);win=mix(cov,win,aa);
  vec3 v=normalize(uEye-vP),r=reflect(-v,n);vec3 env=mix(uHaze*1.1,uSky*1.8,clamp(r.y*1.4+.25,0.,1.));float fr=.12+.88*pow(1.-max(dot(n,v),0.),4.);
  vec3 glass=mix(HEX(22,46,66),HEX(44,96,118),h21(id+sd*77.));if(st==3)glass=mix(glass,sd<.25?HEX(30,90,130):sd<.5?HEX(20,110,120):sd<.75?HEX(70,86,120):HEX(120,92,70),.55);if(st==4)a=mix(a,vec3(1.),step(.84,g.y)*aa*.65);if(st==3)a=mix(a,sd<.3?HEX(232,236,234):sd<.6?HEX(150,170,182):HEX(214,196,170),.30);
  {vec3 tw=matl(vec2(vU.x+sd*50.,up),5.,17.);a=mix(a,skin(a,tw,5.,.05),.6);}
  a=mix(a,glass,win);sp=win*(st==3?.62:.4);float onn=step(h21(id+sd*131.),st==3?.30:st==4?.42:.30);vec3 lamp=mix(HEX(255,196,120),mix(HEX(255,236,200),HEX(150,214,255),step(.86,h21(id+9.))),h21(id+4.));e=lamp*win*mix(.42,onn,aa)*uNight*1.35;
  a*=mix(.70,1.,smoothstep(0.,5.,up));e+=env*sp*fr*(.55+.45*sh);
  if(uNight>.1&&st==4){vec3 neon=sd<.33?HEX(255,40,150):sd<.66?HEX(20,230,240):HEX(255,120,40);e+=neon*(smoothstep(H-1.0,H-.7,up)+smoothstep(.06,.0,abs(fract(fy)-.02))*.35)*uNight*2.2;}
  if(uNight>.1&&st==3)e+=mix(HEX(60,180,255),HEX(255,70,170),step(.5,sd))*smoothstep(H-1.6,H-1.,up)*uNight*2.;}
 if(vN.y<.05){
  // The signed wall coordinate stops at each corner. Emphasise only the larger
  // piers and floor groups so the district view stays legible behind map pins.
  float edge=min(-vU.w,100.+vU.w)*.005*vI.w;
  float pillar=band(edge,.52)*smoothstep(8.,20.,vI.w);
  float height=clamp(up/max(1.,H),0.,1.);
  float ledge=band((fract((up+.14)/14.)-.5)*14.,.37)*smoothstep(14.,32.,H);
  float reveal=band((fract((up+.92)/14.)-.5)*14.,.53)*smoothstep(14.,32.,H);
  float structure=max(pillar,ledge*(st==3?.65:.42));
  a=mix(a,mix(HEX(157,171,174),HEX(226,215,197),sd),structure*.72);
  e*=1.-structure*.70;
  a*=1.-reveal*.36;
  a*=mix(.67,1.,smoothstep(0.,.70,height))*mix(.55,1.,smoothstep(0.,3.2,up));
  if(st==3||st==4){
   float base=1.-smoothstep(3.,4.5,up);
   a=mix(a,HEX(25,49,61),base*.5);
   e+=HEX(250,175,102)*uNight*band(up-3.4,.21)*.58;
  }
 }
 vec3 c=lit(a,n,sh)+e;o=finish(c,vP);}`;
export const TREE_V = VERT + `in vec3 position;in vec3 normal;in vec3 color;in vec4 iT;out vec3 vP,vN,vC;out vec2 vW;uniform mat4 uVP;uniform float uGrow;
void main(){vec2 w=iT.xy*.5;float s=iT.w*.01*uGrow,r=h21(w)*6.283;vec3 p=position*s;float cs=cos(r),sn=sin(r);p.xz=mat2(cs,-sn,sn,cs)*p.xz;vec3 n=normal;n.xz=mat2(cs,-sn,sn,cs)*n.xz;
 float sway=sin(uT*1.3+w.x*.07+w.y*.05)*.018*p.y;p.x+=sway*p.y*.25;p.y*=mix(1.,uHs,.6);vW=w;vP=vec3(w.x-uC.x,0.,uC.y-w.y)+p;vN=n;vC=color*(.82+.4*h21(w+3.));gl_Position=uVP*vec4(vP,1.);}`;
export const TREE_F = COMMON + `in vec3 vP,vN,vC;in vec2 vW;out vec4 o;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float sh=shade(vP+vec3(0.,.4,0.))*clouds(vW);vec3 al=vC;if(uMatOn>.5){vec3 q=vP+vec3(uC.x,0.,-uC.y);vec3 tr=pow(texture(uMat,vec3((q.xz+q.y*vec2(.7,.45))/19.,3.)).rgb,vec3(2.2));float y=lum(tr)/lum(matAvg(3.));al=vC*mix(1.,clamp(y,.15,2.4),.75)*.86;n=relief(vP,n,lum(tr)*3.,2.);}float back=max(dot(-n,uSun),0.)*.35;vec3 c=lit(al,n,sh)+al*uSunCol*back*sh;o=finish(c,vP);}`;
export const DEPTH_F = `precision highp float;out vec4 o;void main(){o=vec4(1.);}`;
