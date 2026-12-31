// PC98ish originals. Apple II low-resolution mixed mode, 1 MHz.
typedef unsigned char u8;
#define IO(a) (*(volatile u8*)(a))
#define LEFT 8
#define RIGHT 21
#define UP 11
#define DOWN 10
static u8* line[24];
static unsigned score;
static u8 seed=47;
static u8 random8(void){
    seed=seed*13+17;
    return seed;
}
static void text(u8 x,u8 y,const char *s){
    while(*s) line[y][x++]=*s++|128;
}
static void points(void){
    unsigned n=score;
    u8 i=39;
    do {line[20][i--]=176+n%10;n/=10;} while(i>=35);
}
static void bar(u8 x,u8 y,u8 width,u8 color){
    u8 *p=line[y]+x;
    while(width--) *p++=color;
}
static u8 key(void){
    u8 k=IO(0xc000);
    if(k<128)return 0;
    __asm__("bit $c010");
    return k&127;
}
static void delay(u8 ticks){
    volatile u8 i;
    while(ticks--){i=255;while(--i){}}
}
static void start(const char *title,const char *help){
    u8 i;
    __asm__("bit $c0e8"); // drive off
    __asm__("bit $c054"); __asm__("bit $c056");
    __asm__("bit $c053"); __asm__("bit $c050");
    for(i=0;i<24;i++){
        line[i]=(u8*)(0x400+128*(i&7)+40*(i>>3));
        bar(0,i,40,i<20?0:160);
    }
    score=0;
    text(0,20,title);text(29,20,"SCORE");points();
    text(0,21,help);
}
static void waitKey(const char *prompt){
    text(0,23,prompt);
    while(!key())seed++;
    bar(0,23,40,160);
}
