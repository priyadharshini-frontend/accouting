import axios from "axios";
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL??"http://localhost:4000/api",withCredentials:true,headers:{"Content-Type":"application/json"}});
let accessToken:string|null=null;export function setAccessToken(token:string|null){accessToken=token;}
api.interceptors.request.use(config=>{if(accessToken)config.headers.Authorization=`Bearer ${accessToken}`;return config;});
let refreshing:Promise<string|null>|null=null;
api.interceptors.response.use(response=>response,async error=>{const original=error.config as (typeof error.config & {_retry?:boolean});if(error.response?.status===401&&!original._retry&&!String(original.url).includes("/auth/")){original._retry=true;refreshing??=api.post("/auth/refresh").then(r=>{const token:string=r.data.data.accessToken;setAccessToken(token);return token;}).catch(()=>{setAccessToken(null);return null;}).finally(()=>{refreshing=null;});const token=await refreshing;if(token){original.headers.Authorization=`Bearer ${token}`;return api(original);}}return Promise.reject(error);});
