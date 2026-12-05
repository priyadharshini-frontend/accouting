import {FormEvent,useState} from "react";
import {Link,Navigate} from "react-router-dom";
import axios from "axios";
import {useAuth} from "../../../app/auth";

export function RegisterPage(){
  const {user,loading,register}=useAuth();
  const [organizationName,setOrganizationName]=useState("");
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [submitting,setSubmitting]=useState(false);

  if(loading)return <main className="container py-5"><p className="text-secondary">Checking session…</p></main>;
  if(user)return <Navigate to="/" replace/>;

  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    setError("");
    if(password.length<12){setError("Password must be at least 12 characters.");return;}
    setSubmitting(true);
    try{await register({organizationName:organizationName.trim(),name:name.trim(),email:email.trim(),password});}
    catch(reason){
      if(axios.isAxiosError(reason)){
        const fields=reason.response?.data?.error?.details?.fieldErrors as Record<string,string[]>|undefined;
        const first=fields?Object.entries(fields).find(([,v])=>v?.length):undefined;
        setError(first?`${first[0]}: ${first[1][0]}`:reason.response?.data?.error?.message??"Registration failed. Please try again.");
      }else setError("Registration failed. Please try again.");
    }finally{setSubmitting(false);}
  };

  return <main className="container min-vh-100 d-flex align-items-center justify-content-center py-4"><div className="card w-100" style={{maxWidth:480}}><div className="card-body p-4 p-md-5"><div className="small text-secondary mb-2">LEDGERLINE</div><h1 className="h3 fw-bold mb-1">Create your organization</h1><p className="text-secondary mb-4">You become the Owner of a new workspace with a default chart of accounts in SAR.</p>{error&&<div className="alert alert-danger" role="alert">{error}</div>}<form onSubmit={submit}><div className="mb-3"><label className="form-label" htmlFor="org">Organization name</label><input id="org" className="form-control" value={organizationName} onChange={e=>setOrganizationName(e.target.value)} minLength={2} maxLength={120} required/></div><div className="mb-3"><label className="form-label" htmlFor="name">Your name</label><input id="name" className="form-control" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={100} required/></div><div className="mb-3"><label className="form-label" htmlFor="reg-email">Email</label><input id="reg-email" type="email" autoComplete="username" className="form-control" value={email} onChange={e=>setEmail(e.target.value)} required/></div><div className="mb-4"><label className="form-label" htmlFor="reg-password">Password</label><input id="reg-password" type="password" autoComplete="new-password" className="form-control" value={password} onChange={e=>setPassword(e.target.value)} minLength={12} maxLength={128} required/><div className="form-text">At least 12 characters.</div></div><button className="btn btn-primary w-100" type="submit" disabled={submitting}>{submitting?"Creating…":"Create organization"}</button></form><p className="text-secondary small mt-4 mb-0 text-center">Already have an account? <Link to="/login">Sign in</Link></p></div></div></main>;
}
