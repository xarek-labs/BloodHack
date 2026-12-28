/* Part of a modified version of NetHack, 2026-12-28; see LICENSE. */
/* BloodHack data generator, part 1: monsters, objects, artifacts. 2026-12-28.
 * Compiles NetHack's own tables and prints them as tab-separated rows. */
#include "hack.h"
#include "../src/monst.c"
#include "../src/objects.c"
#define A(nam, typ, s1, s2, mt, atk, dfn, cry, inv, al, cl, rac, gs, gv, cost, clr, bn) \
    { typ, nam, s1, s2, mt, atk, dfn, cry, inv, al, cl, rac, gs, gv, cost, clr }
#include "artifact.h"
#undef ARTILIST_H
#undef A
#include "artilist.h"

static const char *nn(const char *s) { return s ? s : ""; }

void dump_tables(void)
{
    int i, j;
    for (i = 0; i < NUMMONS; i++) {
        struct permonst *p = &mons_init[i];
        printf("MON\t%s\t%s\t%s\t%d\t%d\t%d\t%d\t%d\t%d\t%u\t%u\t%u\t%u\t%u\t%u\t%u\t%lu\t%lu\t%u\t%u\t%u",
               nn(p->pmnames[0]), nn(p->pmnames[1]), nn(p->pmnames[2]),
               p->mlet, p->mlevel, p->mmove, p->ac, p->mr, p->maligntyp, p->geno,
               p->cwt, p->cnutrit, p->msound, p->msize, p->mresists, p->mconveys,
               p->mflags1, p->mflags2, p->mflags3, p->difficulty, p->mcolor);
        for (j = 0; j < NATTK; j++)
            printf("\t%u,%u,%u,%u", p->mattk[j].aatyp, p->mattk[j].adtyp, p->mattk[j].damn, p->mattk[j].damd);
        printf("\n");
    }
    for (i = 0; i < NUM_OBJECTS; i++) {
        struct objclass *o = &obj_init[i];
        printf("OBJ\t%s\t%s\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%u\t%d\t%d\t%d\t%d\t%d\t%u\n",
               nn(obj_descr_init[i].oc_name), nn(obj_descr_init[i].oc_descr),
               o->oc_name_known, o->oc_merge, o->oc_uses_known, o->oc_magic, o->oc_charged,
               o->oc_unique, o->oc_nowish, o->oc_big, o->oc_tough, o->oc_dir, o->oc_material,
               o->oc_subtyp, o->oc_oprop, o->oc_class, o->oc_delay, o->oc_color, o->oc_prob,
               o->oc_weight, o->oc_cost, o->oc_wsdam, o->oc_wldam, o->oc_oc1, o->oc_oc2, o->oc_nutrition);
    }
    for (i = 0; artilist[i].otyp || i == 0; i++) {
        struct artifact *a = &artilist[i];
        printf("ART\t%s\t%d\t%lu\t%lu\t%lu\t%d,%d,%d,%d\t%d,%d,%d,%d\t%d,%d,%d,%d\t%d\t%d\t%d\t%d\t%d\t%d\t%ld\t%d\n",
               nn(a->name), a->otyp, (unsigned long) a->spfx, (unsigned long) a->cspfx, (unsigned long) a->mtype,
               a->attk.aatyp, a->attk.adtyp, a->attk.damn, a->attk.damd,
               a->defn.aatyp, a->defn.adtyp, a->defn.damn, a->defn.damd,
               a->cary.aatyp, a->cary.adtyp, a->cary.damn, a->cary.damd,
               a->inv_prop, a->alignment, a->role, a->race, a->gen_spe, a->gift_value, a->cost, a->acolor);
    }
}
