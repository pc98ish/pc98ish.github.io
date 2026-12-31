typedef unsigned char UBYTE;
typedef signed char BYTE;
typedef short WORD;
typedef unsigned short UWORD;
typedef int LONG,BOOL;
typedef unsigned int ULONG;
#define TRUE 1
#define FALSE 0
#define NULL ((void*)0)
struct RastPort {int pen;};
void *memset(void *,int,unsigned);
void *memcpy(void *,const void *,unsigned);
void WritePixel(struct RastPort *,int,int);
void RectFill(struct RastPort *,int,int,int,int);
void SetRast(struct RastPort *,int);
#define SetAPen(r,c) ((r)->pen=(c))
