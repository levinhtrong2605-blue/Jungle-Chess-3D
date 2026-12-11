import {analyzeMove} from './engine.mjs';
self.onmessage=({data})=>{try{self.postMessage({token:data.token,move:analyzeMove(data.state,data.level,{timeMs:data.level===4?1400:750}).move});}catch{self.postMessage({token:data.token,error:true});}};
