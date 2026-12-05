import {createContext,useContext,useEffect,useState,ReactNode} from "react";
import axios from "axios";
import {useQueryClient} from "@tanstack/react-query";
import {api,setAccessToken} from "../lib/api";

type User={id:string;name:string;email:string;role:string;organizationId:string;organizationName:string};
type AuthContextValue={
  user:User|null;
  loading:boolean;
  error:string|null;
  login:(email:string,password:string)=>Promise<void>;
  register:(input:{organizationName:string;name:string;email:string;password:string})=>Promise<void>;
  logout:()=>Promise<void>;
  retrySession:()=>void;
};
const AuthContext=createContext<AuthContextValue|null>(null);
let sessionRequest:Promise<User>|null=null;

function refreshSession(){
  sessionRequest??=api.post("/auth/refresh").then(response=>{
    setAccessToken(response.data.data.accessToken);
    return response.data.data.user as User;
  }).finally(()=>{sessionRequest=null;});
  return sessionRequest;
}

export function AuthProvider({children}:{children:ReactNode}){
  const queryClient=useQueryClient();
  const [user,setUser]=useState<User|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);

  const restoreSession=()=>{
    setLoading(true);
    setError(null);
    void refreshSession().then(setUser).catch(reason=>{
      setAccessToken(null);
      setUser(null);
      if(axios.isAxiosError(reason)&&reason.response?.status===401)return;
      setError("Unable to verify your session. Check your connection and try again.");
    }).finally(()=>setLoading(false));
  };

  useEffect(()=>{restoreSession();},[]);

  const login=async(email:string,password:string)=>{
    const response=await api.post("/auth/login",{email,password});
    queryClient.clear();
    setAccessToken(response.data.data.accessToken);
    setUser(response.data.data.user as User);
    setError(null);
  };

  const register=async(input:{organizationName:string;name:string;email:string;password:string})=>{
    const response=await api.post("/auth/register",input);
    queryClient.clear();
    setAccessToken(response.data.data.accessToken);
    setUser(response.data.data.user as User);
    setError(null);
  };

  const logout=async()=>{
    try{await api.post("/auth/logout");}
    finally{queryClient.clear();setAccessToken(null);setUser(null);}
  };

  return <AuthContext.Provider value={{user,loading,error,login,register,logout,retrySession:restoreSession}}>{children}</AuthContext.Provider>;
}

export function useAuth(){
  const context=useContext(AuthContext);
  if(!context)throw new Error("useAuth must be used within AuthProvider");
  return context;
}
