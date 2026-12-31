// NEON PASS — PC98ish original. X68000 256x256 G-VRAM, 16-colour page 0.
typedef unsigned short u16;
#define PIX ((volatile u16 *)0xc00000)
#define PAL ((volatile u16 *)0xe82000)
#define PAD (*(volatile unsigned char *)0xe9a001)
static const unsigned long colors[]={0x100d28,0x261448,0x592387,0x99378e,0xf65287,0xff935c,0xffdf65,0x58f8fd,
 0xf9faff,0x15132e,0x362550,0x61427a,0x1974bf,0x283c82,0xe11c53,0x07071a};
static void box(int x,int y,int w,int h,int c){
 if(x<0){w+=x;x=0;} if(x+w>256)w=256-x;
 if(w<=0||y<0||y+h>256)return;
 while(h-->0){volatile u16 *v=PIX+(y++<<9)+x;for(int i=0;i<w;i++)v[i]=c;}
}
static const char chars[]="0123456789NEOPASZTRUYHICGXF";
static const u16 bits[]={0x7b6f,0x2c97,0x73e7,0x73cf,0x5bc9,0x79cf,0x79ef,0x7249,0x7bef,0x7bcf,
 0x5fed,0x79e7,0x7b6f,0x7be4,0x2bed,0x79cf,0x72a7,0x7492,0x6bad,0x5b6f,0x5a92,0x5bed,0x7497,0x7927,0x796f,0x5aad,0x79e4};
static void text(int x,int y,const char *s,int z,int col){
 while(*s){
  int k=0;while(chars[k]&&chars[k]!=*s)k++;
  if(chars[k])for(int i=0;i<15;i++)if(bits[k]&(16384>>i))box(x+i%3*z,y+i/3*z,z,z,col);
  s++;x+=4*z;
 }
}
static void car(int x,int y,int s,int body,int edge){
 box(x-8*s,y+5*s,16*s,4*s,15);
 box(x-5*s,y,10*s,4*s,body);
 box(x-6*s,y+s,12*s,3*s,body);
 box(x-4*s,y+s,8*s,3*s,9);
 box(x-3*s,y+s,6*s,s,12);
 box(x-7*s,y+3*s,14*s,5*s,body);
 box(x-8*s,y+4*s,16*s,3*s,body);
 box(x-7*s,y+4*s,14*s,s,edge);
 box(x-7*s,y+5*s,14*s,2*s,15);
 for(int j=-6;j<=4;j+=10)box(x+j*s,y+5*s,3*s,s,6);
 box(x-2*s,y+6*s,4*s,s,8);
}
static int absval(int a){return a<0?-a:a;}
static int wave(int x){return absval((x&255)-128)-64;}
static void sky(void){
 for(int y=0;y<104;y++){
  box(0,y,256,1,y<34?0:y<54?1:y<67?2:y<83?3:4);
  int h=absval(y-71),r=0;
  while(r*r+h*h<900)r++;
  if(y<70||y%6>1)box(128-r,y,2*r,1,y<65?6:5);
 }
 for(int i=0;i<56;i++)box(i*97&255,(i*i*23)%56,1,1,i%2?7:8);
 for(int x=0;x<256;x++){
  int h=(absval(x-128)>>2)+wave(5*x)/9+wave(17*x)/13+9;
  box(x,104-h,1,h,2);box(x,104-h,1,1,4);
 }
 for(int i=0;i<43;i++){
  int x=i*6,h=(i*37%13)+absval(x-128)/8;
  box(x,104-h,6,h,9);
  for(int j=3;j<h;j+=4)box(x+2,104-j,2,1,(j+i)%3?3:7);
 }
}
__attribute__((section(".start"))) void boot(void){
 for(int i=0;i<16;i++){
  unsigned long c=colors[i];
  PAL[i]=((c>>3)&31)*2+((c>>19)&31)*64+((c>>11)&31)*2048;
 }
 unsigned t=0,score=0,best=0,seed=41;
 int x=128,mode=0,old=0,pos=0,lane=0,lives=3,flash=0;
 sky();
 for(;;){
  int pad=~PAD,fire=pad&0x60,ev=1;
  if(mode!=1&&fire&&!old){
   mode=1;lives=3;score=0;x=128;pos=0;lane=0;flash=0;sky();
  }
  old=fire;
  if(mode==1){
   x+=((!!(pad&8))-(!!(pad&4)))*4;
   if(x<40)x=40;if(x>216)x=216;
   pos+=3+(score<30?score/6:5)+(fire?2:0);
   if(pos>=200){
    if(absval(x-(128+lane*68))<39){
     ev=9;flash=12;if(!--lives)mode=2;
    }else{score++;ev=5;if(score>best)best=score;}
    seed=seed*1664525+1013904223;lane=(seed>>16)%3-1;pos=0;
   }
  }
  t+=mode==1&&fire?5:3;
  for(int i=0;i<152;i++){
   int y=i+104,w=15+i*4/5,c=128+wave(t/5+i/4)*(152-i)/400;
   int stripe=((i*i/160+t)>>3)&1;
   box(0,y,256,1,stripe?1:2);
   box(c-w-5,y,w*2+10,1,stripe?4:8);
   box(c-w,y,w*2,1,10);
   if(stripe)for(int j=-1;j<=1;j+=2)box(c+j*w/3,y,1+i/57,1,11);
   if((i*i/90+t)%23<2)box(c-w,y,w*2,1,11);
  }
  if(mode==1){
   int d=pos*pos/400;
   car(128+lane*(14+d)/2+wave(t/5)*(100-d)/700,104+d,1+d/45,12,7);
  }
  if(!flash||flash%4<2)car(x,205,3,14,4);
  if(flash)flash--;
  box(0,0,256,15,0);
  char digits[]="00000";
  for(int j=0;j<2;j++){
   unsigned v=j?best:score;
   for(int i=4;i>=0;i--){digits[i]='0'+v%10;v/=10;}
   text(j?207:6,3,digits,2,j?6:7);
  }
  for(int i=0;i<lives;i++)box(108+15*i,5,10,5,4);
  if(mode!=1){
   text(24,25,"NEON PASS",6,3);text(24,22,"NEON PASS",6,7);
   box(48,135,160,48,0);
   text(70,143,mode?"TRY AGAIN":"PASS CARS",3,8);
   if(t%144<108)text(79,166,"Z TO START",2,6);
  }
  *(volatile unsigned long *)0x200=ev;
 }
}
