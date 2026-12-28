/* Part of a modified version of NetHack, 2026-12-28; see LICENSE. */
/* BloodHack data generator, part 3: starting inventory and skills. 2026-12-28. */
#include "../src/u_init.c"
static void inv(const char *n, const struct trobj *t)
{
    printf("INV\t%s\t", n);
    for (; t->trclass; t++) printf("%d,%d,%d,%d,%d,%d;", t->trotyp, (signed char) t->trspe, t->trclass, t->trquan_min, t->trquan_max, t->trbless);
    printf("\n");
}
static void sk(const char *n, const struct def_skill *s)
{
    printf("SKILL\t%s\t", n);
    for (; s->skill != P_NONE; s++) printf("%d,%d;", s->skill, s->skmax);
    printf("\n");
}
void dump_init(void)
{
#define I(x) inv(#x, x);
#define K(x) sk(#x, x);
#include "init_names.h"
}
