// Bus for the PC98ish standalone 68000 programs. No host pointers in guest memory.
#include "m68k.h"
static unsigned char ram[1<<24];
unsigned int m68k_read_memory_8(unsigned a){return ram[a&0xffffff];}
unsigned int m68k_read_memory_16(unsigned a){return m68k_read_memory_8(a)*256+m68k_read_memory_8(a+1);}
unsigned int m68k_read_memory_32(unsigned a){return (m68k_read_memory_16(a)<<16)|m68k_read_memory_16(a+2);}
void m68k_write_memory_8(unsigned a,unsigned v){ram[a&0xffffff]=v;}
void m68k_write_memory_16(unsigned a,unsigned v){m68k_write_memory_8(a,v>>8);m68k_write_memory_8(a+1,v);}
void m68k_write_memory_32(unsigned a,unsigned v){
 m68k_write_memory_16(a,v>>16);m68k_write_memory_16(a+2,v);
 if(a==0x200)m68k_end_timeslice();
}
unsigned char *boot(void){
 m68k_init();m68k_set_cpu_type(M68K_CPU_TYPE_68000);
 m68k_write_memory_32(0,0x1ffffc);m68k_write_memory_32(4,0x10000);
 m68k_pulse_reset();
 return ram;
}
unsigned step(void){
 m68k_execute(16000000);
 return m68k_get_reg(0,M68K_REG_PC);
}
