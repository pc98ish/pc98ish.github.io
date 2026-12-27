/* Original PC98ish boot-sector games. No DOS, ROM or third-party game assets.
 * Build with GNU as --32 --defsym MODE=0/1, then ld -m elf_i386.
 * PC-98 text memory: A000:0000 (80 columns, two bytes per cell).
 */
.intel_syntax noprefix
.code16
.section .text
.global _start
_start:
 jmp entry
 .byte 0x90
 .ascii "PC98ISH "
 .word 1024
 .byte 1
 .word 1
 .byte 2
 .word 192,1232
 .byte 0xfe
 .word 2,8,2
 .long 0,1232
 .byte 0,0,0x29
 .long 0x98141227
 .ascii "PC98ISH    "
 .ascii "FAT12   "
entry:
 push cs
 pop ds
 cld
 mov ax,0xa000
 mov es,ax
 xor di,di
 mov ax,0x0020
 mov cx,2000
 rep stosw
 mov ax,0xa200
 mov es,ax
 xor di,di
 mov ax,0x00e1
 mov cx,2000
 rep stosw
 mov ax,0xa000
 mov es,ax
 mov si,offset title
 mov di,160
 call print
 mov si,offset help
 mov di,480
 call print
 call beep_ok
.if MODE == 0
 mov word ptr [pos], 1640
 mov byte ptr [score],0
 mov word ptr [target], 2100
game:
 mov di,[pos]
 mov ax,'@'
 stosw
 mov di,[target]
 mov ax,'*'
 stosw
 mov si,offset scorelabel
 mov di,3680
 call print
 mov al,[score]
 add al,'0'
 xor ah,ah
 stosw
 call readkey
 mov bx,[pos]
 cmp ah,0x3a
 je up
 cmp ah,0x3d
 je down
 cmp ah,0x3b
 je left
 cmp ah,0x3c
 je right
 cmp al,'8'
 je up
 cmp al,'2'
 je down
 cmp al,'4'
 je left
 cmp al,'6'
 je right
 jmp game
up:
 cmp bx,800
 jb game
 sub bx,160
 jmp moved
down:
 cmp bx,3360
 jae game
 add bx,160
 jmp moved
left:
 mov ax,bx
 xor dx,dx
 mov cx,160
 div cx
 cmp dx,2
 jb game
 sub bx,2
 jmp moved
right:
 mov ax,bx
 xor dx,dx
 mov cx,160
 div cx
 cmp dx,156
 ja game
 add bx,2
moved:
 mov di,[pos]
 mov ax,' '
 stosw
 mov [pos],bx
 cmp bx,[target]
 jne game
 inc byte ptr [score]
 call beep_ok
 cmp byte ptr [score],9
 jne nexttarget
 mov si,offset win
 mov di,3520
 call print
 call readkey
 jmp entry
nexttarget:
 xor ax,ax
 mov al,[score]
 mov cx,250
 mul cx
 add ax,980
 mov [target],ax
 jmp game
title: .asciz "STAR CHASE"
help: .asciz "ARROW KEYS: MOVE @ TO *  |  COLLECT 9 STARS"
scorelabel: .asciz "STARS: "
win: .asciz "ALL STARS FOUND! PRESS ANY KEY TO RESTART."
pos: .word 0
target: .word 0
score: .byte 0
.else
 mov byte ptr [value],0
 mov byte ptr [target],42
 mov byte ptr [score],0
game:
 mov si,offset targetlabel
 mov di,1120
 call print
 mov al,[target]
 call number
 mov si,offset youlabel
 mov di,1600
 call print
 mov al,[value]
 call number
 mov si,offset scorelabel
 mov di,2240
 call print
 mov al,[score]
 call number
 call readkey
 cmp ah,0x3a
 je plus10
 cmp ah,0x3d
 je minus10
 cmp ah,0x3c
 je plus1
 cmp ah,0x3b
 je minus1
 cmp al,13
 je check
 cmp al,'8'
 je plus10
 cmp al,'2'
 je minus10
 cmp al,'6'
 je plus1
 cmp al,'4'
 je minus1
 jmp game
plus10:
 add byte ptr [value],10
 jmp wrap
minus10:
 sub byte ptr [value],10
 jmp wrap
plus1:
 inc byte ptr [value]
 jmp wrap
minus1:
 dec byte ptr [value]
wrap:
 cmp byte ptr [value],100
 jb game
 cmp byte ptr [value],200
 jb overflow
 add byte ptr [value],100
 jmp game
overflow:
 sub byte ptr [value],100
 jmp game
check:
 mov al,[value]
 cmp al,[target]
 jne wrong
 call beep_ok
 inc byte ptr [score]
 cmp byte ptr [score],100
 jb scoreok
 mov byte ptr [score],0
scoreok:
 mov al,[target]
 add al,37
 cmp al,100
 jb save
 sub al,100
save:
 mov [target],al
 jmp game
wrong:
 mov dx,4800
 call beep
 jmp game
number:
 xor ah,ah
 mov bl,10
 div bl
 mov dl,ah
 add al,'0'
 xor ah,ah
 stosw
 mov al,dl
 add al,'0'
 stosw
 ret
title: .asciz "NUMBER DASH"
help: .asciz "UP/DOWN: +/-10  LEFT/RIGHT: +/-1  ENTER: CHECK"
targetlabel: .asciz "TARGET: "
youlabel: .asciz "YOUR NUMBER: "
scorelabel: .asciz "CORRECT: "
value: .byte 0
target: .byte 42
score: .byte 0
.endif
/* Brief original PC-98 motherboard speaker effect, no melody. */
beep_ok:
 push dx
 mov dx,1900
 call beep
 pop dx
 ret
beep:
 push ax
 push cx
 mov al,0x76
 out 0x77,al
 mov al,dl
 out 0x73,al
 mov al,dh
 out 0x73,al
 mov al,0x06
 out 0x37,al
 mov cx,0xffff
beep_wait:
 loop beep_wait
 mov al,0x07
 out 0x37,al
 pop cx
 pop ax
 ret
print:
 lodsb
 test al,al
 jz done
 xor ah,ah
 stosw
 jmp print
done:
 ret
readkey:
 push ds
 push es
 xor ah,ah
 int 0x18
 pop es
 pop ds
 ret
.org 1024
