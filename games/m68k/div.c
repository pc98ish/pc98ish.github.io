// Debian's long branch helpers require a 68020. Keep arithmetic on the 68000.
extern unsigned __udivsi3(unsigned,unsigned);
int __divsi3(int a,int b){
 unsigned q=__udivsi3(a<0?0u-a:(unsigned)a,b<0?0u-b:(unsigned)b);
 return (a<0)!=(b<0)?0u-q:q;
}
int __modsi3(int a,int b){return a-__divsi3(a,b)*b;}
unsigned __umodsi3(unsigned a,unsigned b){return a-__udivsi3(a,b)*b;}
