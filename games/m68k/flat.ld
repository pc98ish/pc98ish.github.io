ENTRY(boot)
SECTIONS {
 . = 0x10000;
 .text : { *(.start) *(.text*) *(.rodata*) }
 .data : { *(.data*) }
 .bss : { *(.bss*) *(COMMON) }
 ASSERT(. < 0x40000, "overlaps chip display memory")
}
