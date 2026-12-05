import {useState} from "react";
import {Link} from "react-router-dom";
import {useMutation,useQuery,useQueryClient} from "@tanstack/react-query";
import axios from "axios";
import {api} from "../../../lib/api";

type Contact={_id:string;name:string};
type Invoice={_id:string;number?:string;contactId?:string;issueDate?:string;dueDate?:string;status:string;total:number};
const formatAmount=(minor:number)=>new Intl.NumberFormat(undefined,{style:"currency",currency:"SAR"}).format(minor/100);
const formatDate=(value?:string)=>value?new Date(value).toLocaleDateString():"—";
const messageFrom=(error:unknown)=>axios.isAxiosError(error)?error.response?.data?.error?.message??"The request failed. Please try again.":"The request failed. Please try again.";

export function InvoicesPage(){
  const client=useQueryClient();
  const [actionError,setActionError]=useState("");
  const invoices=useQuery({queryKey:["sales-invoices"],queryFn:async()=>{const response=await api.get("/sales/invoices");return response.data.data as Invoice[]}});
  const contacts=useQuery({queryKey:["contacts"],queryFn:async()=>{const response=await api.get("/contacts");return response.data.data as Contact[]}});
  const post=useMutation({mutationFn:(id:string)=>api.post(`/sales/invoices/${id}/post`),onSuccess:()=>{setActionError("");void client.invalidateQueries({queryKey:["sales-invoices"]});},onError:error=>setActionError(messageFrom(error))});
  const voidInvoice=useMutation({mutationFn:(id:string)=>api.post(`/sales/invoices/${id}/void`),onSuccess:()=>{setActionError("");void client.invalidateQueries({queryKey:["sales-invoices"]});},onError:error=>setActionError(messageFrom(error))});
  const contactNames=new Map((contacts.data??[]).map(contact=>[contact._id,contact.name]));

  return <><div className="d-flex justify-content-between align-items-center mb-4"><div><div className="small text-secondary">LEDGERLINE / WORKSPACE</div><h1 className="h3 fw-bold mb-0">Sales invoices</h1></div><div className="d-flex gap-2"><Link className="btn btn-outline-primary" to="/sales/receipts">Customer receipts</Link><Link className="btn btn-primary" to="/sales/new">+ New invoice</Link></div></div>{actionError&&<div className="alert alert-danger" role="alert">{actionError}</div>}{invoices.isLoading?<p className="text-secondary">Loading invoices…</p>:invoices.isError?<div className="alert alert-danger" role="alert">{messageFrom(invoices.error)}</div>:<div className="card"><div className="card-body"><div className="table-responsive"><table className="table align-middle"><thead><tr><th>Invoice</th><th>Customer</th><th>Issue date</th><th>Status</th><th className="text-end">Amount</th><th className="text-end">Actions</th></tr></thead><tbody>{invoices.data?.length?invoices.data.map(invoice=><tr key={invoice._id}><td>{invoice.number??"Draft"}</td><td>{invoice.contactId?contactNames.get(invoice.contactId)??"Customer":"—"}</td><td>{formatDate(invoice.issueDate)}</td><td><span className={`badge ${invoice.status==="posted"?"text-bg-success":invoice.status==="void"?"text-bg-secondary":"text-bg-warning"}`}>{invoice.status}</span></td><td className="text-end">{formatAmount(invoice.total)}</td><td className="text-end"><div className="d-inline-flex gap-2"><Link className="btn btn-sm btn-outline-primary" to={`/sales/invoices/${invoice._id}`}>Preview / Print</Link>{invoice.status==="draft"&&<><button className="btn btn-sm btn-primary" disabled={post.isPending||voidInvoice.isPending} onClick={()=>post.mutate(invoice._id)}>{post.isPending?"Posting…":"Post invoice"}</button><button className="btn btn-sm btn-outline-secondary" disabled={post.isPending||voidInvoice.isPending} onClick={()=>{if(window.confirm("Void this draft invoice?"))voidInvoice.mutate(invoice._id);}}>Void</button></>}</div></td></tr>):<tr><td colSpan={6} className="text-center text-secondary py-5">No invoices yet. Create your first sales invoice.</td></tr>}</tbody></table></div></div></div>}</>;
}
