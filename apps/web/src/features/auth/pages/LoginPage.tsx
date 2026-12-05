import {FormEvent,useState} from "react";
import {Link,Navigate,useLocation} from "react-router-dom";
import axios from "axios";
import {useAuth} from "../../../app/auth";

export function LoginPage(){
  const {user,loading,error:sessionError,login,retrySession}=useAuth();
  const location=useLocation();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [submitting,setSubmitting]=useState(false);

  if(loading)return <main className="container py-5"><p className="text-secondary">Checking session…</p></main>;
  if(user){
    const destination=(location.state as {from?:{pathname?:string}}|null)?.from?.pathname??"/";
    return <Navigate to={destination} replace/>;
  }

  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try{await login(email,password);}
    catch(reason){
      setError(axios.isAxiosError(reason)?reason.response?.data?.error?.message??"Sign in failed. Check your credentials.":"Sign in failed. Please try again.");
    }finally{setSubmitting(false);}
  };

  return <main className="container min-vh-100 d-flex align-items-center justify-content-center"><div className="card w-100" style={{maxWidth:440}}><div className="card-body p-4 p-md-5"><div className="small text-secondary mb-2">LEDGERLINE</div><h1 className="h3 fw-bold mb-1">Sign in</h1><p className="text-secondary mb-4">Sign in to manage your accounting workspace.</p>{sessionError&&<div className="alert alert-warning" role="alert">{sessionError} <button type="button" className="btn btn-link p-0 ms-1" onClick={retrySession}>Retry</button></div>}{error&&<div className="alert alert-danger" role="alert">{error}</div>}<form onSubmit={submit}><div className="mb-3"><label className="form-label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="form-control" value={email} onChange={event=>setEmail(event.target.value)} required/></div><div className="mb-4"><label className="form-label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" className="form-control" value={password} onChange={event=>setPassword(event.target.value)} required/></div><button className="btn btn-primary w-100" type="submit" disabled={submitting}>{submitting?"Signing in…":"Sign in"}</button></form><p className="text-secondary small mt-4 mb-0 text-center">New to Ledgerline? <Link to="/register">Create an organization</Link></p></div></div></main>;
}
