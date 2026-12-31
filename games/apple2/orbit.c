#include "arcade.h"
// Wrap around both edges. Collect stars without touching your trail.
static u8 xs[256],ys[256];
static void star(void){
    u8 x,y;
    x=random8()%20;y=random8()%20;
    while(line[y][2*x]){if(++x==20){x=0;y=(y+1)%20;}}
    bar(2*x,y,2,0xdd);
}
void main(void){
    u8 h,t,x,y,k,d,i;
    for(;;){
        start("ORBIT TAIL","ARROWS STEER    EDGES WRAP AROUND");
        text(0,22,"EAT GOLD STARS   AVOID YOUR TAIL");
        t=0;h=6;d=RIGHT;
        for(i=0;i<=h;i++){
            xs[i]=i+4;ys[i]=10;bar(2*xs[i],10,2,0xcc);
        }
        bar(20,10,2,255);
        for(i=0;i<8;i++)star();
        waitKey("PRESS ANY KEY TO PLAY");
        for(;;){
            delay(score<300?38-score/12:13);
            k=key();
            if((k==LEFT||k==RIGHT)&&(d==UP||d==DOWN))d=k;
            if((k==UP||k==DOWN)&&(d==LEFT||d==RIGHT))d=k;
            x=xs[h];y=ys[h];
            if(d==LEFT)x=x?x-1:19;
            if(d==RIGHT)x=(x+1)%20;
            if(d==UP)y=y?y-1:19;
            if(d==DOWN)y=(y+1)%20;
            k=line[y][x*2];
            if(k&&k!=0xdd)break;
            bar(2*xs[h],ys[h],2,0xcc);
            h++;xs[h]=x;ys[h]=y;bar(2*x,y,2,255);
            if(k){score+=10;points();if(score==1000)break;star();}
            else{bar(2*xs[t],ys[t],2,0);t++;}
        }
        waitKey(score==1000?"YOU WIN!   ANY KEY TO REPLAY":"CRASH!   ANY KEY TO RETRY");
    }
}
