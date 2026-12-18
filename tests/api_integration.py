"""Real HTTP + MySQL verification. Only use against the disposable test DB (port 3307).
Run from starter-kit: python tests/api_integration.py
MYSQL_BIN, MYSQL_TEST_PORT, API_BASE may override the local test defaults.
The script RESETS appointments/history on the test server; never targets port 3306.
"""
import json, os, subprocess, urllib.request, urllib.error
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
BASE=os.getenv("API_BASE","http://localhost:8080")
PORT=os.getenv("MYSQL_TEST_PORT","3307")
if PORT == "3306": raise SystemExit("Refusing the normal MySQL port")
MYSQL=os.getenv("MYSQL_BIN",r"C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe")
SEED=(Path(__file__).resolve().parents[1]/"clinicq-booking/database/init.sql").read_text()
INSERT=SEED[SEED.index("INSERT INTO appointments"):]
results=[]
def sql(text):
    return subprocess.run([MYSQL,"--default-character-set=utf8mb4","-h127.0.0.1","-P"+PORT,"-uroot","-N","clinicq_db"],input=text,text=True,encoding="utf-8",capture_output=True,check=True).stdout.strip()
def reset(): sql("DELETE FROM reschedule_logs; DELETE FROM appointments;"+INSERT)
def call(method,path,body=None,status=200):
    raw=None if body is None else json.dumps(body).encode()
    req=urllib.request.Request(BASE+path,data=raw,method=method,headers={"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req) as r: code,data=r.status,json.load(r)
    except urllib.error.HTTPError as e: code,data=e.code,json.load(e)
    results.append({"method":method,"path":path,"input":body,"status":code,"response":data})
    assert code==status,(path,status,code,data)
    if code>=400: assert isinstance(data.get("error"),str),data
    return data
def post(id,action,body=None,status=200):return call("POST",f"/api/appointments/{id}/{action}",body,status)
def check(condition,description):
    assert condition,description
    print("PASS",description)
def res(id,date="2026-12-28",time="09:30",status=200):return post(id,"reschedule",{"newDate":date,"newStartTime":time},status)
reset()
for keyword in ["nguyen","%20Nguyen","NGUYEN%20"]:
    d=call("GET","/api/appointments?patient="+keyword)
    check([a["id"] for a in d["appointments"]]==[1,8,19],"trim/case "+keyword)
check(len(call("GET","/api/appointments?patient=%20%20")["appointments"])==22,"blank search")
check([a["id"] for a in call("GET","/api/appointments?patient=nguyen&status=BOOKED&specialty=GENERAL")["appointments"]]==[1],"combined filters")
for query in ["specialty=INVALID","status=INVALID"]:call("GET","/api/appointments?"+query,status=400)
for id,time in [(1,"07:55"),(2,"09:15"),(12,"10:45")]:
    check(post(id,"check-in",{"arrivalTime":time})["appointment"]["arrivalTime"]==time,"check-in early / exact 15")
post(1,"check-in",{"arrivalTime":"08:00"},409)
post(4,"check-in",{"arrivalTime":"08:00"},409)
post(99999,"check-in",{"arrivalTime":"08:00"},404)
reset()
for body in [None,{}, {"arrivalTime":"24:00"},{"arrivalTime":"09:60"},{"arrivalTime":"9:00"},{"arrivalTime":"08:00:00"}]:post(1,"check-in",body,400)
post(12,"check-in",{"arrivalTime":"10:50"},409)
a=call("GET","/api/appointments/12")["appointment"]
check(a["status"]=="BOOKED" and a["arrivalTime"] is None and a["rescheduleFee"]==0,"late rejection unchanged")
check(res(12)["fee"]==45000,"late patient reschedules at same-day fee")
for id,expected in [(5,0),(4,35000),(6,38000),(1,45000)]:
    reset(); d=res(id);check(d["fee"]==expected and len(d["history"])==1,"fee by old notice days "+str(id))
reset();res(5,"2026-12-24","09:00",409)
check(res(6,"2026-12-27","14:00")["fee"]==38000,"cancelled releases slot")
check(res(6,"2026-12-28","14:00")["appointment"]["rescheduleCount"]==2,"second change allowed")
res(6,"2026-12-29","14:00",409)
check(len(call("GET","/api/appointments/6")["history"])==2,"history after new HTTP read")
res(8,status=409);res(10,status=409);res(99999,status=404)
for id in [3,7,13]:res(id,status=409)
reset()
for date,time in [("2026-12-23","09:00"),("2027-01-07","09:00"),("2026-02-30","09:00"),("2026-1-01","09:00"),("2026-12-29","08:00"),("2026-12-28","12:00"),("2026-12-28","13:00"),("2026-12-28","09:15"),("2026-12-28","17:00")]:res(11,date,time,400)
check(res(11,"2027-01-06","16:30")["appointment"]["appointmentDate"]=="2027-01-06","14-day upper boundary")
reset()
for body in [{"serviceFee":-1},{"serviceFee":"100"},{"serviceFee":1.5},{"serviceFee":True},{"serviceFee":None},{"discountCode":"health10"},{"discountCode":" HEALTH10"},{"discountCode":"VIP50"},{"discountCode":None},{"serviceFee":2147483647}]:post(3,"complete",body,400)
post(1,"complete",{},409);post(99999,"complete",{},404)
check(post(3,"complete",{})["appointment"]["totalAmount"]==200000,"default service and no code")
for action in ["check-in","reschedule","complete"]:post(3,action,{},409)
reset();d=post(9,"complete",{"serviceFee":150000,"discountCode":"HEALTH10"})["appointment"]
check(d["discountAmount"]==34000 and d["totalAmount"]==301000 and d["completedDate"]=="2026-12-23","discount half-up and completion date")
d=post(3,"complete",{"serviceFee":400000,"discountCode":"HEALTH10"})["appointment"]
check(d["discountAmount"]==50000 and d["totalAmount"]==550000,"discount cap")
reset();sql("UPDATE appointments SET reschedule_fee=35000 WHERE id=9")
d=post(9,"complete",{"serviceFee":150000,"discountCode":"HEALTH10"})["appointment"]
check(d["discountAmount"]==34000 and d["totalAmount"]==336000,"reschedule fee excluded from discount")
reset();d=call("GET","/api/reports/doctors?from=2026-12-05&to=2026-12-22")
check([r["doctorId"] for r in d["doctors"]]==[1,2,3,4,5,6],"report every doctor ordered")
check([r["revenue"] for r in d["doctors"]]==[0,459000,250000,580000,250000,368000],"seed report revenue")
check([r["cancelledCount"] for r in d["doctors"]]==[1,0,1,0,0,0],"seed cancellations")
check(all(r["revenue"]==r["completedCount"]==r["cancelledCount"]==0 for r in call("GET","/api/reports/doctors?from=2027-01-01&to=2027-01-01")["doctors"]),"empty report zeros")
for query in ["","from=2026-12-01","from=2026-02-30&to=2026-12-23","from=2026-12-24&to=2026-12-23"]:call("GET","/api/reports/doctors?"+query,status=400)
sql("UPDATE appointments SET completed_date='2027-01-01' WHERE id=22")
check(call("GET","/api/reports/doctors?from=2026-12-05&to=2026-12-05")["doctors"][1]["revenue"]==185000,"report appointmentDate and inclusive ends")
reset()
payload={"doctorId":1,"patientName":"Regression patient","appointmentDate":"2026-12-28","startTime":"11:30"}
call("POST","/api/appointments",payload,201);call("POST","/api/appointments",payload,409)
for t in ["12:00","13:00","09:15","24:00"]:call("POST","/api/appointments",{**payload,"startTime":t},400)
reset()
# Alternate fees and IDs demonstrate calculations are data-driven.
sql("UPDATE appointments SET consultation_fee=215000,reschedule_fee=17000 WHERE id=9")
d=post(9,"complete",{"serviceFee":107500,"discountCode":"HEALTH10"})["appointment"]
check(d["discountAmount"]==32000 and d["totalAmount"]==307500,"alternate amounts / rounding down")
reset()
with ThreadPoolExecutor(max_workers=2) as pool:
    def book(_):
        req=urllib.request.Request(BASE+"/api/appointments",data=json.dumps(payload).encode(),headers={"Content-Type":"application/json"})
        try:
            with urllib.request.urlopen(req) as r:return r.status
        except urllib.error.HTTPError as e:return e.code
    statuses=sorted(pool.map(book,range(2)))
check(statuses==[201,409],"simultaneous booking holds one slot")
reset();res(4);res(6,"2026-12-27","14:00")
out=Path(__file__).resolve().parents[1]/"docs/evidence/api-results.json"
out.parent.mkdir(exist_ok=True);out.write_text(json.dumps({"httpRequests":len(results),"concurrentBookingStatuses":statuses,"results":results},ensure_ascii=False,indent=2),encoding="utf-8")
print("ALL PASS:",len(results),"HTTP requests + concurrent booking. Evidence:",out)
