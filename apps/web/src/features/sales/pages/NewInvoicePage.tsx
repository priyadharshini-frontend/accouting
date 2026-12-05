import {FormEvent,useMemo,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {useMutation,useQuery,useQueryClient} from "@tanstack/react-query";
import axios from "axios";
import {api} from "../../../lib/api";

type Contact={_id:string;name:string;type:"customer"|"vendor"|"both"};
type Line={description:string;quantity:string;unitPrice:string;taxRateBps:number};
const toInputDate=(date:Date)=>new Date(date.getTime()-date.getTimezoneOffset()*60_000).toISOString().slice(0,10);
const today=()=>toInputDate(new Date());
const futureDate=()=>{const date=new Date();date.setDate(date.getDate()+30);return toInputDate(date);};
const parseMinorUnits=(value:string)=>/^\d+(\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):null;
const messageFrom=(error:unknown)=>axios.isAxiosError(error)?error.response?.data?.error?.message??"The request failed. Please try again.":"The request failed. Please try again.";

export function NewInvoicePage(){
  const navigate=useNavigate();
  const client=useQueryClient();
  const contacts=useQuery({queryKey:["contacts"],queryFn:async()=>{const response=await api.get("/contacts");return response.data.data as Contact[]}});
  const [contactId,setContactId]=useState("");
  const [issueDate,setIssueDate]=useState(today);
  const [dueDate,setDueDate]=useState(futureDate);
  const [lines,setLines]=useState<Line[]>([{description:"",quantity:"1",unitPrice:"",taxRateBps:1500}]);
  const [newContactName,setNewContactName]=useState("");
  const [newContactEmail,setNewContactEmail]=useState("");
  const [showNewContact,setShowNewContact]=useState(false);
  const [error,setError]=useState("");

  const lineValues=lines.map(line=>({description:line.description.trim(),quantity:Number(line.quantity),unitPrice:parseMinorUnits(line.unitPrice),taxRateBps:line.taxRateBps}));
  const totals=useMemo(()=>{
    const net=lineValues.reduce((sum,line)=>sum+(line.unitPrice??0)*line.quantity,0);
    const tax=lineValues.reduce((sum,line)=>sum+Math.round((line.unitPrice??0)*line.quantity*line.taxRateBps/10000),0);
    return {net,tax,total:net+tax};
  },[lines]);

  const createInvoice=useMutation({
    mutationFn:()=>api.post("/sales/invoices",{contactId,issueDate,dueDate,lines:lineValues.map(line=>({description:line.description,quantity:line.quantity,unitPrice:line.unitPrice,taxRateBps:line.taxRateBps})),idempotencyKey:crypto.randomUUID()}),
    onSuccess:()=>{void client.invalidateQueries({queryKey:["sales-invoices"]});navigate("/sales");},
    onError:reason=>setError(messageFrom(reason))
  });
  const createContact=useMutation({
    mutationFn:async()=>{const response=await api.post("/contacts",{name:newContactName.trim(),type:"customer",...(newContactEmail.trim()?{email:newContactEmail.trim()}: {})});return response.data.data as Contact;},
    onSuccess:contact=>{setContactId(contact._id);setNewContactName("");setNewContactEmail("");setShowNewContact(false);setError("");void client.invalidateQueries({queryKey:["contacts"]});},
    onError:reason=>setError(messageFrom(reason))
  });

  const updateLine=(index:number,updates:Partial<Line>)=>setLines(current=>current.map((line,lineIndex)=>lineIndex===index?{...line,...updates}:line));
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    setError("");
    if(!contactId){setError("Select or add a customer before creating the invoice.");return;}
    if(!issueDate||!dueDate||dueDate<issueDate){setError("Due date must be on or after the issue date.");return;}
    if(lineValues.some(line=>!line.description||!Number.isInteger(line.quantity)||line.quantity<1||line.unitPrice===null||line.unitPrice<0)){setError("Enter a description, whole-number quantity, and valid amount for every line.");return;}
    if(lineValues.some(line=>!Number.isSafeInteger(line.unitPrice!*line.quantity))||!Number.isSafeInteger(totals.total)){setError("The invoice total is too large.");return;}
    createInvoice.mutate();
  };

  return <><div className="d-flex justify-content-between align-items-center mb-4"><div><div className="small text-secondary">LEDGERLINE / SALES</div><h1 className="h3 fw-bold mb-0">New invoice</h1></div><Link className="btn btn-outline-secondary" to="/sales">Back to invoices</Link></div>{error&&<div className="alert alert-danger" role="alert">{error}</div>}{contacts.isError&&<div className="alert alert-danger" role="alert">Could not load customers: {messageFrom(contacts.error)}</div>}<form onSubmit={submit}><div className="card mb-3"><div className="card-body"><h2 className="h5 mb-3">Invoice details</h2><div className="row g-3"><div className="col-md-6"><label className="form-label" htmlFor="customer">Customer</label><div className="d-flex gap-2"><select id="customer" className="form-select" value={contactId} onChange={event=>setContactId(event.target.value)} required disabled={contacts.isLoading}><option value="">Select a customer</option>{contacts.data?.filter(contact=>contact.type==="customer"||contact.type==="both").map(contact=><option key={contact._id} value={contact._id}>{contact.name}</option>)}</select><button type="button" className="btn btn-outline-primary text-nowrap" onClick={()=>setShowNewContact(value=>!value)}>+ Add customer</button></div>{contacts.data?.filter(contact=>contact.type==="customer"||contact.type==="both").length===0&&!showNewContact&&<small className="text-secondary">Add a customer to get started.</small>}{showNewContact&&<div className="border rounded p-3 mt-3"><h3 className="h6">New customer</h3><div className="row g-2"><div className="col-md-6"><input className="form-control" aria-label="Customer name" placeholder="Customer name" value={newContactName} onChange={event=>setNewContactName(event.target.value)}/></div><div className="col-md-6"><input className="form-control" aria-label="Customer email (optional)" type="email" placeholder="Email (optional)" value={newContactEmail} onChange={event=>setNewContactEmail(event.target.value)}/></div></div><button className="btn btn-sm btn-outline-primary mt-2" type="button" disabled={createContact.isPending} onClick={()=>{if(!newContactName.trim()){setError("Enter the customer name.");return;}createContact.mutate();}}>{createContact.isPending?"Adding…":"Save customer"}</button></div>}</div><div className="col-md-3"><label className="form-label" htmlFor="issueDate">Issue date</label><input id="issueDate" className="form-control" type="date" value={issueDate} onChange={event=>setIssueDate(event.target.value)} required/></div><div className="col-md-3"><label className="form-label" htmlFor="dueDate">Due date</label><input id="dueDate" className="form-control" type="date" value={dueDate} onChange={event=>setDueDate(event.target.value)} required/></div></div></div></div><div className="card mb-3"><div className="card-body"><div className="d-flex justify-content-between align-items-center mb-3"><h2 className="h5 mb-0">Invoice lines</h2><button className="btn btn-sm btn-outline-primary" type="button" onClick={()=>setLines(current=>[...current,{description:"",quantity:"1",unitPrice:"",taxRateBps:1500}])}>+ Add line</button></div><div className="table-responsive"><table className="table align-middle"><thead><tr><th>Description</th><th style={{width:110}}>Quantity</th><th style={{width:170}}>Unit price (SAR)</th><th style={{width:140}}>VAT</th><th style={{width:145}} className="text-end">Line total</th><th></th></tr></thead><tbody>{lines.map((line,index)=>{const unitPrice=parseMinorUnits(line.unitPrice)??0;const lineNet=unitPrice*(Number(line.quantity)||0);const lineTax=Math.round(lineNet*line.taxRateBps/10000);return <tr key={index}><td><input className="form-control" aria-label={`Line ${index+1} description`} value={line.description} onChange={event=>updateLine(index,{description:event.target.value})} required/></td><td><input className="form-control" aria-label={`Line ${index+1} quantity`} type="number" min="1" step="1" value={line.quantity} onChange={event=>updateLine(index,{quantity:event.target.value})} required/></td><td><input className="form-control" aria-label={`Line ${index+1} unit price`} type="number" min="0" step="0.01" value={line.unitPrice} onChange={event=>updateLine(index,{unitPrice:event.target.value})} required/></td><td><select className="form-select" aria-label={`Line ${index+1} VAT`} value={line.taxRateBps} onChange={event=>updateLine(index,{taxRateBps:Number(event.target.value)})}><option value={1500}>15%</option><option value={0}>0%</option></select></td><td className="text-end">{((lineNet+lineTax)/100).toFixed(2)} SAR</td><td>{lines.length>1&&<button type="button" className="btn btn-sm btn-outline-danger" aria-label={`Remove line ${index+1}`} onClick={()=>setLines(current=>current.filter((_,lineIndex)=>lineIndex!==index))}>×</button>}</td></tr>})}</tbody></table></div><div className="d-flex justify-content-end"><div style={{minWidth:240}}><div className="d-flex justify-content-between"><span>Subtotal</span><strong>{(totals.net/100).toFixed(2)} SAR</strong></div><div className="d-flex justify-content-between"><span>VAT</span><strong>{(totals.tax/100).toFixed(2)} SAR</strong></div><div className="d-flex justify-content-between border-top mt-2 pt-2 fs-5"><span>Total</span><strong>{(totals.total/100).toFixed(2)} SAR</strong></div></div></div></div></div><div className="d-flex justify-content-end gap-2"><Link className="btn btn-outline-secondary" to="/sales">Cancel</Link><button className="btn btn-primary" type="submit" disabled={createInvoice.isPending||contacts.isLoading}>{createInvoice.isPending?"Saving…":"Save draft invoice"}</button></div></form></>;
}
