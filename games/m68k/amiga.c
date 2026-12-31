// Standalone port of Chris Collins' Nova Defense. See site/m68k/NOVA.txt.
#include "nova/draw.h"
#define REG(addr) (*(volatile UWORD *)(0xdff000+(addr)))
#define PLANE(i) ((UBYTE *)(0x40000+10240*(i)))
void *memset(void *p,int v,unsigned n){
 UBYTE *b=p; while(n--)*b++=v; return p;
}
void *memcpy(void *p,const void *s,unsigned n){
 UBYTE *b=p;const UBYTE *a=s;while(n--)*b++=*a++;return p;
}
void WritePixel(struct RastPort *r,int x,int y){
 if((unsigned)x>=320||(unsigned)y>=256)return;
 int offset=y*40+(x>>3),mask=128>>(x&7);
 for(int i=0;i<4;i++){
  UBYTE *b=PLANE(i)+offset;
  if(r->pen&(1<<i))*b|=mask;else *b&=~mask;
 }
}
void RectFill(struct RastPort *r,int x,int y,int right,int bottom){
 for(;y<=bottom;y++)for(int a=x;a<=right;a++)WritePixel(r,a,y);
}
void SetRast(struct RastPort *r,int c){
 for(int i=0;i<4;i++)memset(PLANE(i),(c>>i&1)?255:0,10240);
}
static const UWORD colors[]={0,0xfff,0x0d0,0x080,0xe22,0xfa0,0xee,0xe2e,0xff0,0x44f,0x88f,0xf64,0x4f4,0x888,0xf80,0xaaa};
static GameState game;
__attribute__((section(".start"))) void boot(void){
 struct RastPort r={0};
 InputState input={0};
 for(int i=0;i<16;i++)REG(0x180+i*2)=colors[i];
 REG(0x100)=0x4200;
 for(int i=0;i<4;i++)*(volatile ULONG *)(0xdff0e0+i*4)=(ULONG)PLANE(i);
 game_init(&game);
 for(;;){
  int stick=REG(0xc);
  input.left=!!(stick&512);input.right=!!(stick&2);
  int fire=!(*(volatile UBYTE *)0xbfe001&128);
  input.fire_pressed=fire&&(!input.fire||game.state==STATE_PLAYING);input.fire=fire;
  game_update(&game,&input);
  if(game.state==STATE_TITLE)draw_title(&r,&game);
  else if(game.state==STATE_GAMEOVER)draw_gameover(&r,&game);
  else draw_game(&r,&game);
  *(volatile ULONG *)0x200=1+(game.ev_shoot?2:0)+(game.ev_alien_hit?4:0)+(game.ev_player_hit?8:0);
 }
}
