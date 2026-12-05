import {useQuery} from "@tanstack/react-query";
import {Link,useParams} from "react-router-dom";
import axios from "axios";
import {api} from "../../../lib/api";

type InvoiceLine={description:string;quantity:number;unitPrice:number;taxRateBps:number};
type Invoice={_id:string;number?:string;issueDate?:string;dueDate?:string;status:"draft"|"posted"|"void";lines:InvoiceLine[];net:number;tax:number;total:number};
type Party={name:string;email?:string;phone?:string;address?:string;vatNumber?:string};
type PreviewData={invoice:Invoice;customer:Party|null;organization:Party&{currency?:string}|null};
const messageFrom=(error:unknown)=>axios.isAxiosError(error)?error.response?.data?.error?.message??"The request failed. Please try again.":"The request failed. Please try again.";
const money=(minor:number,currency="SAR")=>new Intl.NumberFormat(undefined,{style:"currency",currency}).format(minor/100);
const date=(value?:string)=>value?new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"2-digit"}):"—";

export function InvoicePreviewPage(){
 const {id=""}=useParams();
 const preview=useQuery({queryKey:["sales-invoice",id],queryFn:async()=>{const response=await api.get(`/sales/invoices/${id}`);return response.data.data as PreviewData;},enabled:Boolean(id)});
 if(preview.isLoading)return <p className="text-secondary">Loading invoice…</p>;
 if(preview.isError||!preview.data)return <><div className="alert alert-danger" role="alert">{preview.isError?messageFrom(preview.error):"Invoice not found."}</div><Link className="btn btn-outline-secondary" to="/sales">Back to invoices</Link></>;
 const {invoice,customer,organization}=preview.data;
 const currency=organization?.currency??"SAR";
 return <div className="invoice-preview-page">
  <div className="d-flex justify-content-between align-items-center mb-4 invoice-toolbar">
   <div><div className="small text-secondary">LEDGERLINE / SALES</div><h1 className="h3 fw-bold mb-0">Invoice preview</h1></div>
   <div className="d-flex gap-2"><Link className="btn btn-outline-secondary" to="/sales">Back</Link><button type="button" className="btn btn-primary" onClick={()=>window.print()}>Print / Save PDF</button></div>
  </div>
  <article className="invoice-print-area bg-white border rounded-3 p-4 p-md-5">
   <header className="d-flex justify-content-between align-items-start gap-4 border-bottom pb-4 mb-4">
    <div><div className="text-uppercase fw-bold text-primary small mb-2">Invoice from</div><h2 className="h3 fw-bold mb-2">{organization?.name??"Your organization"}</h2>{organization?.address&&<p className="mb-1 text-secondary" style={{whiteSpace:"pre-line"}}>{organization.address}</p>}{organization?.phone&&<p className="mb-1 text-secondary">{organization.phone}</p>}{organization?.vatNumber&&<p className="mb-0 text-secondary">VAT No: {organization.vatNumber}</p>}</div>
    <div className="text-end"><div className="display-6 fw-bold">INVOICE</div><div className="fs-5 fw-semibold">{invoice.number??"DRAFT"}</div><span className={`badge mt-2 ${invoice.status==="posted"?"text-bg-success":invoice.status==="void"?"text-bg-secondary":"text-bg-warning"}`}>{invoice.status.toUpperCase()}</span></div>
   </header>
   <section className="row g-4 mb-4">
    <div className="col-sm-7"><div className="small text-uppercase text-secondary fw-semibold mb-2">Bill to</div><h3 className="h5 fw-bold">{customer?.name??"Customer"}</h3>{customer?.address&&<p className="mb-1 text-secondary" style={{whiteSpace:"pre-line"}}>{customer.address}</p>}{customer?.email&&<p className="mb-1 text-secondary">{customer.email}</p>}{customer?.phone&&<p className="mb-1 text-secondary">{customer.phone}</p>}{customer?.vatNumber&&<p className="mb-0 text-secondary">VAT No: {customer.vatNumber}</p>}</div>
    <div className="col-sm-5"><div className="row g-3"><div className="col-6"><div className="small text-secondary">Invoice date</div><strong>{date(invoice.issueDate)}</strong></div><div className="col-6"><div className="small text-secondary">Due date</div><strong>{date(invoice.dueDate)}</strong></div></div></div>
   </section>
   <div className="table-responsive"><table className="table invoice-lines-table align-middle"><thead><tr><th>Description</th><th className="text-end">Qty</th><th className="text-end">Unit price</th><th className="text-end">VAT</th><th className="text-end">Amount</th></tr></thead><tbody>{invoice.lines.map((line,index)=>{const lineNet=line.quantity*line.unitPrice;const lineTax=Math.round(lineNet*line.taxRateBps/10000);return <tr key={index}><td>{line.description}</td><td className="text-end">{line.quantity}</td><td className="text-end">{money(line.unitPrice,currency)}</td><td className="text-end">{(line.taxRateBps/100).toFixed(2)}%</td><td className="text-end">{money(lineNet+lineTax,currency)}</td></tr>;})}</tbody></table></div>
   <div className="d-flex justify-content-end mt-4"><div className="invoice-totals"><div className="d-flex justify-content-between gap-5 py-1"><span>Subtotal</span><strong>{money(invoice.net,currency)}</strong></div><div className="d-flex justify-content-between gap-5 py-1"><span>VAT</span><strong>{money(invoice.tax,currency)}</strong></div><div className="d-flex justify-content-between gap-5 border-top mt-2 pt-3 fs-5"><strong>Total</strong><strong>{money(invoice.total,currency)}</strong></div></div></div>
   <footer className="border-top mt-5 pt-3 text-center text-secondary small">Thank you for your business.</footer>
  </article>
  <style>{`@media print {
   @page { size: A4; margin: 14mm; }
   html, body { background: #fff !important; }
   body * { visibility: hidden !important; }
   .invoice-print-area, .invoice-print-area * { visibility: visible !important; }
   .invoice-print-area { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; border: 0 !important; border-radius: 0 !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; }
   .invoice-toolbar { display: none !important; }
   .invoice-lines-table { width: 100% !important; }
   .invoice-preview-page { margin: 0 !important; padding: 0 !important; }
   .invoice-print-area .table { --bs-table-bg: #fff; }
   .invoice-print-area tr { break-inside: avoid; }
  }
  .invoice-totals { min-width: 260px; }
  .invoice-lines-table thead th { background: #f4f6f9; white-space: nowrap; }
  .invoice-lines-table td, .invoice-lines-table th { padding: .85rem .65rem; }
  @media(max-width:576px){.invoice-print-area{padding:1rem!important}.invoice-totals{min-width:220px}}
  `}</style>
 </div>;
}
