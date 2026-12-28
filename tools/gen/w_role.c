/* Part of a modified version of NetHack, 2026-12-28; see LICENSE. */
/* BloodHack data generator, part 2: roles and races. 2026-12-28. */
#include "../src/role.c"
/* A priest's gods are not in the table. */
#define N(s) ((s) ? (s) : "")
static const char *nn(const char *s) { return s ? s : ""; }
static void adv(const struct RoleAdvance *a) { printf("\t%d,%d,%d,%d,%d,%d", a->infix, a->inrnd, a->lofix, a->lornd, a->hifix, a->hirnd); }
void dump_roles(void)
{
    int i, j;
    for (i = 0; roles[i].name.m; i++) {
        const struct Role *r = &roles[i];
        printf("ROLE\t%s\t%s", r->name.m, nn(r->name.f));
        for (j = 0; j < 9; j++) printf("\t%s|%s", nn(r->rank[j].m), nn(r->rank[j].f));
        printf("\t%s\t%s\t%s\t%s\t%s\t%s", N(r->lgod), N(r->ngod), N(r->cgod), r->filecode, r->homebase, r->intermed);
        printf("\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d", r->mnum, r->petnum, r->ldrnum, r->guardnum, r->neminum,
               r->enemy1num, r->enemy2num, r->enemy1sym, r->enemy2sym, r->questarti);
        printf("\t%d\t", r->allow);
        for (j = 0; j < 6; j++) printf("%s%d", j ? "," : "", r->attrbase[j]);
        printf("\t");
        for (j = 0; j < 6; j++) printf("%s%d", j ? "," : "", r->attrdist[j]);
        adv(&r->hpadv); adv(&r->enadv);
        printf("\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\n", r->xlev, r->initrecord, r->spelbase, r->spelheal, r->spelshld, r->spelarmr, r->spelstat, r->spelspec, r->spelsbon);
    }
    for (i = 0; races[i].noun; i++) {
        const struct Race *r = &races[i];
        printf("RACE\t%s\t%s\t%s\t%s\t%d\t%d\t%d\t%d\t", r->noun, r->adj, r->coll, r->filecode, r->mnum, r->mummynum, r->zombienum, r->allow);
        for (j = 0; j < 6; j++) printf("%s%d", j ? "," : "", r->attrmin[j]);
        printf("\t");
        for (j = 0; j < 6; j++) printf("%s%d", j ? "," : "", r->attrmax[j]);
        adv(&r->hpadv); adv(&r->enadv);
        printf("\t%d\t%d\t%d\n", r->selfmask, r->lovemask, r->hatemask);
    }
}
