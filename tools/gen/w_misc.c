/* Part of a modified version of NetHack, 2026-12-28; see LICENSE. */
/* BloodHack data generator, part 4: map symbols and shops. 2026-12-28. */
#include "../src/drawing.c"
#include "../src/shknam.c"
void dump_misc(void)
{
    int i, j;
    for (i = 0; i < MAXPCHARS; i++)
        printf("SYM\t%d\t%s\t%d\n", defsyms[i].sym, defsyms[i].explanation ? defsyms[i].explanation : "", defsyms[i].color);
    for (i = 0; i < MAXMCLASSES; i++)
        printf("MSYM\t%d\t%s\t%s\n", def_monsyms[i].sym, def_monsyms[i].name ? def_monsyms[i].name : "", def_monsyms[i].explain ? def_monsyms[i].explain : "");
    for (i = 0; i < MAXOCLASSES; i++)
        printf("OSYM\t%d\t%s\t%s\n", def_oc_syms[i].sym, def_oc_syms[i].name ? def_oc_syms[i].name : "", def_oc_syms[i].explain ? def_oc_syms[i].explain : "");
    for (i = 0; shtypes[i].name; i++) {
        printf("SHOP\t%s\t%d\t%d\t%d\t", shtypes[i].name, shtypes[i].symb, shtypes[i].prob, shtypes[i].shdist);
        for (j = 0; j < 9; j++) printf("%d,%d;", shtypes[i].iprobs[j].iprob, shtypes[i].iprobs[j].itype);
        printf("\t");
        for (j = 0; shtypes[i].shknms[j]; j++) printf("%s%s", j ? "|" : "", shtypes[i].shknms[j]);
        printf("\n");
    }
}
