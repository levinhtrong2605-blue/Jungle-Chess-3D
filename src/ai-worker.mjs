import {chooseMove} from './engine.mjs';
self.onmessage=({data})=>{try{self.postMessage({token:data.token,move:chooseMove(data.state,data.level)});}catch{self.postMessage({token:data.token,error:true});}};
