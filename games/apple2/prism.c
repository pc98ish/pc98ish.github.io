#include "arcade.h"
static const u8 color[]={0x33,0x11,0x99,0xdd,0xcc,0x66};
void main(void){
    u8 x,y,i,j,p,k,lives;
    signed char dx,dy;
    for(;;){
        start("PRISM BREAK","LEFT/RIGHT MOVE   Z OR X TO SERVE");
        text(0,22,"BREAK ALL 48 TILES    BALLS: 3");
        for(i=0;i<6;i++)for(j=0;j<8;j++)bar(5*j,i+1,4,color[i]);
        lives=3;
        while(lives&&score<480){
            p=16;x=20;y=17;dx=1;dy=-1;
            bar(0,18,40,0);bar(p,18,8,0xee);line[y][x]=255;
            waitKey("PRESS ANY KEY TO SERVE");
            for(;;){
                delay(18);
                k=key();bar(p,18,8,0);
                if(k==LEFT&&p)p=p>2?p-3:0;
                if(k==RIGHT&&p<32)p=p<30?p+3:32;
                bar(p,18,8,0xee);line[y][x]=0;
                if((x==0&&dx<0)||(x==39&&dx>0))dx=-dx;
                if(!y)dy=1;
                x+=dx;y+=dy;
                if(y==18){
                    if(x<p||x>=p+8){lives--;line[22][29]=176+lives;break;}
                    dx=x<p+4?-1:1;dy=-1;y=17;
                }
                if(line[y][x]){
                    bar(x/5*5,y,4,0);dy=-dy;score+=10;points();
                    if(score==480)break;
                }
                line[y][x]=255;
            }
        }
        waitKey(lives?"YOU WIN!   ANY KEY TO REPLAY":"GAME OVER   ANY KEY TO RETRY");
    }
}
