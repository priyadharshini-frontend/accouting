import {itemRepository} from "./repository";export const itemService={list:(org:string)=>itemRepository.list(org),create:(org:string,data:Record<string,unknown>)=>itemRepository.create(org,data)};
