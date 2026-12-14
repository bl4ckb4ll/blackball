#!/usr/bin/env python3
"""Verify the seed only. Not an independent source replay or training export."""
import argparse
import copy
import csv
import json
from decimal import Decimal
from pathlib import Path

HERE = Path(__file__).resolve().parent

def require(ok, message):
    if not ok:
        raise ValueError(message)

def verify(d):
    require(d["status"] == "seed_not_moon_qualified", "seed qualification changed")
    rows = d["enrollment"] + d["tuition"] + d["finance"]
    by = {r["id"]: r for r in rows}
    require(len(rows) == len(by), "duplicate row ID")
    entities = {e["id"] for e in d["entities"]}
    require(all(r["source"] in d["sources"] and r["entity"] in entities and r["locator"] for r in rows), "orphan source, entity or locator")
    require(all(r["value"] is not None or r["status"] == "unreported_in_selected_cell" for r in rows), "missing value not explicit")
    require(all(r["status"] in {"reported_seed", "unreported_in_selected_cell", "conflicts_with_table_1A_do_not_use"} for r in rows), "unsupported promotion")
    require(len({r["entity"] for r in d["tuition"]}) == 15 and len(d["tuition"]) == 120, "public price roster")
    require(all(r["credits"] == {"undergraduate_lower":30,"undergraduate_upper":30,"masters":24,"phd":16}[r["level"]] for r in d["tuition"]), "price denominator")
    def e(period,level,dim="all",category="all"):
        return by[f"UMAA:{period}:{level}:{dim}:{category}"]["value"]
    for period in ["fall2024","fall2025"]:
        levels=["undergraduate","graduate_excluding_professional","professional"]
        require(sum(e(period,l) for l in levels)==e(period,"all"), "enrollment partition")
        for level in levels+["all"]:
            require(e(period,level,"citizenship","domestic")+e(period,level,"citizenship","international")==e(period,level),"citizenship partition")
            require(e(period,level,"tuition_residency","resident")+e(period,level,"tuition_residency","nonresident")==e(period,level),"residency partition")
        for dim,cats in [("citizenship",["domestic","international"]),("tuition_residency",["resident","nonresident"])]:
            for cat in cats:
                require(sum(e(period,l,dim,cat) for l in levels)==e(period,"all",dim,cat),"level marginal")
        require(sum(e(period,l) for l in ["masters_degree_seeking","doctorate_degree_seeking","graduate_non_degree"])==e(period,"graduate_excluding_professional"),"graduate degree partition")
        for prefix in ["undergraduate","professional"]:
            require(e(period,prefix+"_degree_seeking")+e(period,prefix+"_non_degree")==e(period,prefix),"degree-seeking partition")
        def msu(level,dim="all",cat="all"):
            return by[f"MSU:{period}:{level}:{dim}:{cat}"]["value"]
        require(sum(msu(l) for l in ["undergraduate","graduate_research","graduate_professional"])==sum(msu("all","geographic_origination",c) for c in ["in_state","out_of_state","international"]),"MSU separate marginals")
    require(not any(r["entity"]=="UMAA" and r["level"]=="masters_degree_seeking" and r["dimension"]=="citizenship" for r in d["enrollment"]),"invented joint cell")
    def f(m):
        r=by["UM-CONSOLIDATED:fy2025:"+m]
        require(r["basis"]=="audited_accrual" and r["unit"]=="USD thousands","audit basis or unit")
        return r["value"]
    require(f("gross_tuition_fees")-f("tuition_scholarship_allowances")==f("net_tuition_fees"),"tuition bridge")
    require(sum(f(m) for m in ["net_tuition_fees","federal_grants_contracts","state_local_grants_contracts","nongovernmental_sponsored_programs","educational_department_sales","patient_care_net_revenue","student_residence_net_fees","other_auxiliary_revenue","student_loan_interest_fees"])==f("total_operating_revenue"),"operating revenue bridge")
    require(sum(f(m) for m in ["compensation_benefits","supplies_services","depreciation","scholarships_fellowships_expense"])==f("total_operating_expenses"),"natural expenses")
    require(sum(r["value"] for r in d["finance"] if r["id"].startswith("UM-CONSOLIDATED:fy2025:functional_"))==f("total_operating_expenses"),"functional expenses")
    require(all(r["basis"]=="approved_budget_not_actual" for r in d["finance"] if r["entity"]=="MSU"),"budget promoted to actual")
    def price(res,level):
        r=by[f"UMAA:ay2025-26:{res}:{level}"]
        require(r["status"]=="reported_seed" and r["unit"]=="USD/year","unusable price")
        return r["value"]
    p="fall2025"
    res=e(p,"undergraduate","tuition_residency","resident")
    non=e(p,"undergraduate","tuition_residency","nonresident")
    intl=e(p,"undergraduate","citizenship","international")
    masters=e(p,"masters_degree_seeking")
    max_res=min(masters,e(p,"graduate_excluding_professional","tuition_residency","resident"))
    max_non=min(masters,e(p,"graduate_excluding_professional","tuition_residency","nonresident"))
    expected={
        "undergrad_all_lower":res*price("resident","undergraduate_lower")+non*price("nonresident","undergraduate_lower"),
        "undergrad_all_upper":res*price("resident","undergraduate_upper")+non*price("nonresident","undergraduate_upper"),
        "international_undergrad_all_nonresident_lower":intl*price("nonresident","undergraduate_lower"),
        "masters_min_nonresident_mix":max_res*price("resident","masters")+(masters-max_res)*price("nonresident","masters"),
        "masters_max_nonresident_mix":(masters-max_non)*price("resident","masters")+max_non*price("nonresident","masters"),
    }
    require(len(d["estimates"])==len(expected),"estimate coverage")
    for r in d["estimates"]:
        require(r["entity"]=="UMAA" and r["period"]=="ay2025-26" and r["status"]=="conditional_headline_scenario" and r["assumptions"],"estimate scope/status")
        require(r["value"]==expected.pop(r["id"].split(":")[-1]),"estimate arithmetic")
        require(all(i in by and by[i]["entity"]=="UMAA" and by[i]["period"] in ("fall2025","ay2025-26") for i in r["inputs"]),"estimate source mismatch")
        if "international_undergrad" in r["id"]:
            require(r.get("overlaps"),"subset overlap missing")
    require(not expected,"missing estimate")
    return by

def controls(d):
    # Mutations must fail; these test the seed-specific invariant checks.
    def reject(change):
        altered=copy.deepcopy(d)
        change(altered)
        try:
            verify(altered)
        except (ValueError, KeyError):
            return
        raise ValueError("negative control accepted")
    reject(lambda x:x["enrollment"].append(x["enrollment"][0]))
    reject(lambda x:x["enrollment"][0].update(value=0))
    reject(lambda x:x["enrollment"][0].update(source="no-source"))
    reject(lambda x:x["finance"][0].update(value=1))
    reject(lambda x:next(r for r in x["finance"] if r["entity"]=="MSU").update(basis="audited_accrual"))
    reject(lambda x:x["estimates"][0].update(period="fy2025"))
    reject(lambda x:x["estimates"][2].pop("overlaps"))
    reject(lambda x:x["estimates"][0].update(value=123))
    reject(lambda x:x["tuition"][0].update(credits=12))

def propositions(d):
    # Machine-readable candidate statements, NOT an eligible training set.
    for kind in ["enrollment","tuition","finance"]:
        for r in d[kind]:
            if r["status"]!="reported_seed":
                continue
            src=d["sources"][r["source"]]
            fields={k:r[k] for k in r if k not in {"id","source","locator","status"}}
            yield {"id":r["id"],"kind":kind,"statement_fields":fields,"source_url":src["url"],"locator":r["locator"],"qualification":"seed_not_moon_qualified","training_eligible":False}
    lookup={r["id"]:r for k in ["enrollment","tuition","finance"] for r in d[k]}
    for r in d["estimates"]:
        yield {"id":r["id"],"kind":"conditional_estimate","statement_fields":r,"sources":[{"id":i,"url":d["sources"][lookup[i]["source"]]["url"],"locator":lookup[i]["locator"]} for i in r["inputs"]],"qualification":"seed_not_moon_qualified","training_eligible":False}

if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--propositions",action="store_true")
    args=ap.parse_args()
    data=json.loads((HERE/"pilot.json").read_text())
    by=verify(data)
    controls(data)
    with (HERE/"searches/michigan.tsv").open() as f:
        manifest={r["source_id"]:r["url"] for r in csv.DictReader(f,delimiter="\t")}
    require(manifest=={k.lower():v["url"] for k,v in data["sources"].items()},"manifest/source mismatch")
    if args.propositions:
        for r in propositions(data):
            print(json.dumps(r,ensure_ascii=False,sort_keys=True))
    else:
        print(f"{len(by)} seed rows; {len(data['estimates'])} estimates; 9 mutation controls; no Moon qualification")
