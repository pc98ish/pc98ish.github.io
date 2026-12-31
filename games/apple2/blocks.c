#include "arcade.h"
static u8 grid[20][8],marked[20][8];
static const u8 colors[]={0x11,0xcc,0x66,0xdd,0x33};
static u8 pair[2],x,y;
static void cell(u8 col,u8 row,u8 c){
    bar(5+col*4,row,3,c);
}
static void draw(u8 show){
    cell(x,y,show?pair[0]:0);
    cell(x,y+1,show?pair[1]:0);
}
static void clearMatches(void){
    u8 i,j,c,n,k;
    do{
        n=0;
        for(j=0;j<20;j++)for(i=0;i<8;i++){
            c=grid[j][i];
            if(!c)continue;
            if(i>1&&grid[j][i-1]==c&&grid[j][i-2]==c)
                marked[j][i]=marked[j][i-1]=marked[j][i-2]=1;
            if(j>1&&grid[j-1][i]==c&&grid[j-2][i]==c)
                marked[j][i]=marked[j-1][i]=marked[j-2][i]=1;
        }
        for(i=0;i<8;i++){
            k=20;
            for(j=20;j--;){
                if(marked[j][i]){marked[j][i]=0;n++;cell(i,j,255);}
                else if(grid[j][i])grid[--k][i]=grid[j][i];
            }
            while(k)grid[--k][i]=0;
        }
        if(n){
            delay(30);score+=10*n;points();
            for(j=0;j<20;j++)for(i=0;i<8;i++)cell(i,j,grid[j][i]);
        }
    }while(n);
}
void main(void){
    u8 i,j,k,a,t;
    for(;;){
        start("BLOCKS 98","LEFT/RIGHT  Z/X SWAP  SPACE DROP");
        text(0,22,"MATCH 3 COLORS ACROSS OR DOWN");
        for(j=0;j<20;j++){
            bar(3,j,1,0x55);bar(37,j,1,0x55);
            for(i=0;i<8;i++){
                grid[j][i]=j<17?0:colors[(i+j*2)%5];
                if(grid[j][i])cell(i,j,grid[j][i]);
            }
        }
        waitKey("PRESS ANY KEY TO PLAY");
        while(!grid[1][3]&&!grid[0][3]){
            x=3;y=0;t=0;
            for(i=0;i<2;i++)pair[i]=colors[random8()%5];
            draw(1);
            for(;;){
                delay(3);k=key();
                if(!k&&++t<30)continue;
                draw(0);
                a=x;
                if(k==LEFT)a--;
                if(k==RIGHT)a++;
                if(a<8&&!grid[y][a]&&!grid[y+1][a])x=a;
                if(k=='Z'||k=='X'){a=pair[0];pair[0]=pair[1];pair[1]=a;}
                if(!k||k==DOWN||k==' '){
                    t=0;
                    if(k==' ')while(y<18&&!grid[y+2][x])y++;
                    if(y==18||grid[y+2][x])break;
                    y++;
                }
                draw(1);
            }
            grid[y][x]=pair[0];grid[y+1][x]=pair[1];draw(1);
            clearMatches();
        }
        waitKey("GAME OVER   PRESS ANY KEY TO RETRY");
    }
}
