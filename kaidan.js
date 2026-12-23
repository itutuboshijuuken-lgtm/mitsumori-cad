/* 階段の加工図（回り階段の柱の欠き・回りの段板）— 見積即答CAD の別ファイル（CAD-1199）。
   前半＝形の計算の部品 polygon-clipping 0.15.7（MIT License・Copyright (c) 2018 Mike Fogel）をそのまま入れた物。後半＝階段の加工図。
   直す時は後半（「階段の加工図」から下）だけ直す。 */
!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):(t="undefined"!=typeof globalThis?globalThis:t||self).polygonClipping=e()}(this,(function(){"use strict";
/**
     * splaytree v3.1.2
     * Fast Splay tree for Node and browser
     *
     * @author Alexander Milevski <info@w8r.name>
     * @license MIT
     * @preserve
     */
/*! *****************************************************************************
    Copyright (c) Microsoft Corporation. All rights reserved.
    Licensed under the Apache License, Version 2.0 (the "License"); you may not use
    this file except in compliance with the License. You may obtain a copy of the
    License at http://www.apache.org/licenses/LICENSE-2.0

    THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
    KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
    WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
    MERCHANTABLITY OR NON-INFRINGEMENT.

    See the Apache Version 2.0 License for specific language governing permissions
    and limitations under the License.
    ***************************************************************************** */function t(t,e){var n,r,i,o,s={label:0,sent:function(){if(1&i[0])throw i[1];return i[1]},trys:[],ops:[]};return o={next:l(0),throw:l(1),return:l(2)},"function"==typeof Symbol&&(o[Symbol.iterator]=function(){return this}),o;function l(o){return function(l){return function(o){if(n)throw new TypeError("Generator is already executing.");for(;s;)try{if(n=1,r&&(i=2&o[0]?r.return:o[0]?r.throw||((i=r.return)&&i.call(r),0):r.next)&&!(i=i.call(r,o[1])).done)return i;switch(r=0,i&&(o=[2&o[0],i.value]),o[0]){case 0:case 1:i=o;break;case 4:return s.label++,{value:o[1],done:!1};case 5:s.label++,r=o[1],o=[0];continue;case 7:o=s.ops.pop(),s.trys.pop();continue;default:if(!(i=s.trys,(i=i.length>0&&i[i.length-1])||6!==o[0]&&2!==o[0])){s=0;continue}if(3===o[0]&&(!i||o[1]>i[0]&&o[1]<i[3])){s.label=o[1];break}if(6===o[0]&&s.label<i[1]){s.label=i[1],i=o;break}if(i&&s.label<i[2]){s.label=i[2],s.ops.push(o);break}i[2]&&s.ops.pop(),s.trys.pop();continue}o=e.call(t,s)}catch(t){o=[6,t],r=0}finally{n=i=0}if(5&o[0])throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}([o,l])}}}var e=function(t,e){this.next=null,this.key=t,this.data=e,this.left=null,this.right=null};function n(t,e){return t>e?1:t<e?-1:0}function r(t,n,r){for(var i=new e(null,null),o=i,s=i;;){var l=r(t,n.key);if(l<0){if(null===n.left)break;if(r(t,n.left.key)<0){var h=n.left;if(n.left=h.right,h.right=n,null===(n=h).left)break}s.left=n,s=n,n=n.left}else{if(!(l>0))break;if(null===n.right)break;if(r(t,n.right.key)>0){h=n.right;if(n.right=h.left,h.left=n,null===(n=h).right)break}o.right=n,o=n,n=n.right}}return o.right=n.left,s.left=n.right,n.left=i.right,n.right=i.left,n}function i(t,n,i,o){var s=new e(t,n);if(null===i)return s.left=s.right=null,s;var l=o(t,(i=r(t,i,o)).key);return l<0?(s.left=i.left,s.right=i,i.left=null):l>=0&&(s.right=i.right,s.left=i,i.right=null),s}function o(t,e,n){var i=null,o=null;if(e){var s=n((e=r(t,e,n)).key,t);0===s?(i=e.left,o=e.right):s<0?(o=e.right,e.right=null,i=e):(i=e.left,e.left=null,o=e)}return{left:i,right:o}}function s(t,e,n,r,i){if(t){r(e+(n?"└── ":"├── ")+i(t)+"\n");var o=e+(n?"    ":"│   ");t.left&&s(t.left,o,!1,r,i),t.right&&s(t.right,o,!0,r,i)}}var l=function(){function l(t){void 0===t&&(t=n),this._root=null,this._size=0,this._comparator=t}return l.prototype.insert=function(t,e){return this._size++,this._root=i(t,e,this._root,this._comparator)},l.prototype.add=function(t,n){var i=new e(t,n);null===this._root&&(i.left=i.right=null,this._size++,this._root=i);var o=this._comparator,s=r(t,this._root,o),l=o(t,s.key);return 0===l?this._root=s:(l<0?(i.left=s.left,i.right=s,s.left=null):l>0&&(i.right=s.right,i.left=s,s.right=null),this._size++,this._root=i),this._root},l.prototype.remove=function(t){this._root=this._remove(t,this._root,this._comparator)},l.prototype._remove=function(t,e,n){var i;return null===e?null:0===n(t,(e=r(t,e,n)).key)?(null===e.left?i=e.right:(i=r(t,e.left,n)).right=e.right,this._size--,i):e},l.prototype.pop=function(){var t=this._root;if(t){for(;t.left;)t=t.left;return this._root=r(t.key,this._root,this._comparator),this._root=this._remove(t.key,this._root,this._comparator),{key:t.key,data:t.data}}return null},l.prototype.findStatic=function(t){for(var e=this._root,n=this._comparator;e;){var r=n(t,e.key);if(0===r)return e;e=r<0?e.left:e.right}return null},l.prototype.find=function(t){return this._root&&(this._root=r(t,this._root,this._comparator),0!==this._comparator(t,this._root.key))?null:this._root},l.prototype.contains=function(t){for(var e=this._root,n=this._comparator;e;){var r=n(t,e.key);if(0===r)return!0;e=r<0?e.left:e.right}return!1},l.prototype.forEach=function(t,e){for(var n=this._root,r=[],i=!1;!i;)null!==n?(r.push(n),n=n.left):0!==r.length?(n=r.pop(),t.call(e,n),n=n.right):i=!0;return this},l.prototype.range=function(t,e,n,r){for(var i=[],o=this._comparator,s=this._root;0!==i.length||s;)if(s)i.push(s),s=s.left;else{if(o((s=i.pop()).key,e)>0)break;if(o(s.key,t)>=0&&n.call(r,s))return this;s=s.right}return this},l.prototype.keys=function(){var t=[];return this.forEach((function(e){var n=e.key;return t.push(n)})),t},l.prototype.values=function(){var t=[];return this.forEach((function(e){var n=e.data;return t.push(n)})),t},l.prototype.min=function(){return this._root?this.minNode(this._root).key:null},l.prototype.max=function(){return this._root?this.maxNode(this._root).key:null},l.prototype.minNode=function(t){if(void 0===t&&(t=this._root),t)for(;t.left;)t=t.left;return t},l.prototype.maxNode=function(t){if(void 0===t&&(t=this._root),t)for(;t.right;)t=t.right;return t},l.prototype.at=function(t){for(var e=this._root,n=!1,r=0,i=[];!n;)if(e)i.push(e),e=e.left;else if(i.length>0){if(e=i.pop(),r===t)return e;r++,e=e.right}else n=!0;return null},l.prototype.next=function(t){var e=this._root,n=null;if(t.right){for(n=t.right;n.left;)n=n.left;return n}for(var r=this._comparator;e;){var i=r(t.key,e.key);if(0===i)break;i<0?(n=e,e=e.left):e=e.right}return n},l.prototype.prev=function(t){var e=this._root,n=null;if(null!==t.left){for(n=t.left;n.right;)n=n.right;return n}for(var r=this._comparator;e;){var i=r(t.key,e.key);if(0===i)break;i<0?e=e.left:(n=e,e=e.right)}return n},l.prototype.clear=function(){return this._root=null,this._size=0,this},l.prototype.toList=function(){return function(t){var n=t,r=[],i=!1,o=new e(null,null),s=o;for(;!i;)n?(r.push(n),n=n.left):r.length>0?n=(n=s=s.next=r.pop()).right:i=!0;return s.next=null,o.next}(this._root)},l.prototype.load=function(t,n,r){void 0===n&&(n=[]),void 0===r&&(r=!1);var i=t.length,o=this._comparator;if(r&&f(t,n,0,i-1,o),null===this._root)this._root=h(t,n,0,i),this._size=i;else{var s=function(t,n,r){var i=new e(null,null),o=i,s=t,l=n;for(;null!==s&&null!==l;)r(s.key,l.key)<0?(o.next=s,s=s.next):(o.next=l,l=l.next),o=o.next;null!==s?o.next=s:null!==l&&(o.next=l);return i.next}(this.toList(),function(t,n){for(var r=new e(null,null),i=r,o=0;o<t.length;o++)i=i.next=new e(t[o],n[o]);return i.next=null,r.next}(t,n),o);i=this._size+i,this._root=u({head:s},0,i)}return this},l.prototype.isEmpty=function(){return null===this._root},Object.defineProperty(l.prototype,"size",{get:function(){return this._size},enumerable:!0,configurable:!0}),Object.defineProperty(l.prototype,"root",{get:function(){return this._root},enumerable:!0,configurable:!0}),l.prototype.toString=function(t){void 0===t&&(t=function(t){return String(t.key)});var e=[];return s(this._root,"",!0,(function(t){return e.push(t)}),t),e.join("")},l.prototype.update=function(t,e,n){var s=this._comparator,l=o(t,this._root,s),h=l.left,u=l.right;s(t,e)<0?u=i(e,n,u,s):h=i(e,n,h,s),this._root=function(t,e,n){return null===e?t:(null===t||((e=r(t.key,e,n)).left=t),e)}(h,u,s)},l.prototype.split=function(t){return o(t,this._root,this._comparator)},l.prototype[Symbol.iterator]=function(){var e,n,r;return t(this,(function(t){switch(t.label){case 0:e=this._root,n=[],r=!1,t.label=1;case 1:return r?[3,6]:null===e?[3,2]:(n.push(e),e=e.left,[3,5]);case 2:return 0===n.length?[3,4]:[4,e=n.pop()];case 3:return t.sent(),e=e.right,[3,5];case 4:r=!0,t.label=5;case 5:return[3,1];case 6:return[2]}}))},l}();function h(t,n,r,i){var o=i-r;if(o>0){var s=r+Math.floor(o/2),l=t[s],u=n[s],f=new e(l,u);return f.left=h(t,n,r,s),f.right=h(t,n,s+1,i),f}return null}function u(t,e,n){var r=n-e;if(r>0){var i=e+Math.floor(r/2),o=u(t,e,i),s=t.head;return s.left=o,t.head=t.head.next,s.right=u(t,i+1,n),s}return null}function f(t,e,n,r,i){if(!(n>=r)){for(var o=t[n+r>>1],s=n-1,l=r+1;;){do{s++}while(i(t[s],o)<0);do{l--}while(i(t[l],o)>0);if(s>=l)break;var h=t[s];t[s]=t[l],t[l]=h,h=e[s],e[s]=e[l],e[l]=h}f(t,e,n,l,i),f(t,e,l+1,r,i)}}const c=(t,e)=>t.ll.x<=e.x&&e.x<=t.ur.x&&t.ll.y<=e.y&&e.y<=t.ur.y,p=(t,e)=>{if(e.ur.x<t.ll.x||t.ur.x<e.ll.x||e.ur.y<t.ll.y||t.ur.y<e.ll.y)return null;const n=t.ll.x<e.ll.x?e.ll.x:t.ll.x,r=t.ur.x<e.ur.x?t.ur.x:e.ur.x;return{ll:{x:n,y:t.ll.y<e.ll.y?e.ll.y:t.ll.y},ur:{x:r,y:t.ur.y<e.ur.y?t.ur.y:e.ur.y}}};let g=Number.EPSILON;void 0===g&&(g=Math.pow(2,-52));const a=g*g,y=(t,e)=>{if(-g<t&&t<g&&-g<e&&e<g)return 0;const n=t-e;return n*n<a*t*e?0:t<e?-1:1};class x{constructor(){this.tree=new l,this.round(0)}round(t){const e=this.tree.add(t),n=this.tree.prev(e);if(null!==n&&0===y(e.key,n.key))return this.tree.remove(t),n.key;const r=this.tree.next(e);return null!==r&&0===y(e.key,r.key)?(this.tree.remove(t),r.key):t}}const b=new class{constructor(){this.reset()}reset(){this.xRounder=new x,this.yRounder=new x}round(t,e){return{x:this.xRounder.round(t),y:this.yRounder.round(e)}}},v=11102230246251565e-32,d=134217729,m=(3+8*v)*v;function E(t,e,n,r,i){let o,s,l,h,u=e[0],f=r[0],c=0,p=0;f>u==f>-u?(o=u,u=e[++c]):(o=f,f=r[++p]);let g=0;if(c<t&&p<n)for(f>u==f>-u?(s=u+o,l=o-(s-u),u=e[++c]):(s=f+o,l=o-(s-f),f=r[++p]),o=s,0!==l&&(i[g++]=l);c<t&&p<n;)f>u==f>-u?(s=o+u,h=s-o,l=o-(s-h)+(u-h),u=e[++c]):(s=o+f,h=s-o,l=o-(s-h)+(f-h),f=r[++p]),o=s,0!==l&&(i[g++]=l);for(;c<t;)s=o+u,h=s-o,l=o-(s-h)+(u-h),u=e[++c],o=s,0!==l&&(i[g++]=l);for(;p<n;)s=o+f,h=s-o,l=o-(s-h)+(f-h),f=r[++p],o=s,0!==l&&(i[g++]=l);return 0===o&&0!==g||(i[g++]=o),g}function S(t){return new Float64Array(t)}const _=22204460492503146e-32,w=11093356479670487e-47,k=S(4),R=S(8),I=S(12),P=S(16),N=S(4);function A(t,e,n,r,i,o){const s=(e-o)*(n-i),l=(t-i)*(r-o),h=s-l,u=Math.abs(s+l);return Math.abs(h)>=33306690738754716e-32*u?h:-function(t,e,n,r,i,o,s){let l,h,u,f,c,p,g,a,y,x,b,v,S,A,O,L,$,M;const z=t-i,B=n-i,G=e-o,T=r-o;A=z*T,p=d*z,g=p-(p-z),a=z-g,p=d*T,y=p-(p-T),x=T-y,O=a*x-(A-g*y-a*y-g*x),L=G*B,p=d*G,g=p-(p-G),a=G-g,p=d*B,y=p-(p-B),x=B-y,$=a*x-(L-g*y-a*y-g*x),b=O-$,c=O-b,k[0]=O-(b+c)+(c-$),v=A+b,c=v-A,S=A-(v-c)+(b-c),b=S-L,c=S-b,k[1]=S-(b+c)+(c-L),M=v+b,c=M-v,k[2]=v-(M-c)+(b-c),k[3]=M;let q=function(t,e){let n=e[0];for(let r=1;r<t;r++)n+=e[r];return n}(4,k),C=_*s;if(q>=C||-q>=C)return q;if(c=t-z,l=t-(z+c)+(c-i),c=n-B,u=n-(B+c)+(c-i),c=e-G,h=e-(G+c)+(c-o),c=r-T,f=r-(T+c)+(c-o),0===l&&0===h&&0===u&&0===f)return q;if(C=w*s+m*Math.abs(q),q+=z*f+T*l-(G*u+B*h),q>=C||-q>=C)return q;A=l*T,p=d*l,g=p-(p-l),a=l-g,p=d*T,y=p-(p-T),x=T-y,O=a*x-(A-g*y-a*y-g*x),L=h*B,p=d*h,g=p-(p-h),a=h-g,p=d*B,y=p-(p-B),x=B-y,$=a*x-(L-g*y-a*y-g*x),b=O-$,c=O-b,N[0]=O-(b+c)+(c-$),v=A+b,c=v-A,S=A-(v-c)+(b-c),b=S-L,c=S-b,N[1]=S-(b+c)+(c-L),M=v+b,c=M-v,N[2]=v-(M-c)+(b-c),N[3]=M;const F=E(4,k,4,N,R);A=z*f,p=d*z,g=p-(p-z),a=z-g,p=d*f,y=p-(p-f),x=f-y,O=a*x-(A-g*y-a*y-g*x),L=G*u,p=d*G,g=p-(p-G),a=G-g,p=d*u,y=p-(p-u),x=u-y,$=a*x-(L-g*y-a*y-g*x),b=O-$,c=O-b,N[0]=O-(b+c)+(c-$),v=A+b,c=v-A,S=A-(v-c)+(b-c),b=S-L,c=S-b,N[1]=S-(b+c)+(c-L),M=v+b,c=M-v,N[2]=v-(M-c)+(b-c),N[3]=M;const j=E(F,R,4,N,I);A=l*f,p=d*l,g=p-(p-l),a=l-g,p=d*f,y=p-(p-f),x=f-y,O=a*x-(A-g*y-a*y-g*x),L=h*u,p=d*h,g=p-(p-h),a=h-g,p=d*u,y=p-(p-u),x=u-y,$=a*x-(L-g*y-a*y-g*x),b=O-$,c=O-b,N[0]=O-(b+c)+(c-$),v=A+b,c=v-A,S=A-(v-c)+(b-c),b=S-L,c=S-b,N[1]=S-(b+c)+(c-L),M=v+b,c=M-v,N[2]=v-(M-c)+(b-c),N[3]=M;const U=E(j,I,4,N,P);return P[U-1]}(t,e,n,r,i,o,u)}const O=(t,e)=>t.x*e.y-t.y*e.x,L=(t,e)=>t.x*e.x+t.y*e.y,$=(t,e,n)=>{const r=A(t.x,t.y,e.x,e.y,n.x,n.y);return r>0?-1:r<0?1:0},M=t=>Math.sqrt(L(t,t)),z=(t,e,n)=>{const r={x:e.x-t.x,y:e.y-t.y},i={x:n.x-t.x,y:n.y-t.y};return O(i,r)/M(i)/M(r)},B=(t,e,n)=>{const r={x:e.x-t.x,y:e.y-t.y},i={x:n.x-t.x,y:n.y-t.y};return L(i,r)/M(i)/M(r)},G=(t,e,n)=>0===e.y?null:{x:t.x+e.x/e.y*(n-t.y),y:n},T=(t,e,n)=>0===e.x?null:{x:n,y:t.y+e.y/e.x*(n-t.x)};class q{static compare(t,e){const n=q.comparePoints(t.point,e.point);return 0!==n?n:(t.point!==e.point&&t.link(e),t.isLeft!==e.isLeft?t.isLeft?1:-1:F.compare(t.segment,e.segment))}static comparePoints(t,e){return t.x<e.x?-1:t.x>e.x?1:t.y<e.y?-1:t.y>e.y?1:0}constructor(t,e){void 0===t.events?t.events=[this]:t.events.push(this),this.point=t,this.isLeft=e}link(t){if(t.point===this.point)throw new Error("Tried to link already linked events");const e=t.point.events;for(let t=0,n=e.length;t<n;t++){const n=e[t];this.point.events.push(n),n.point=this.point}this.checkForConsuming()}checkForConsuming(){const t=this.point.events.length;for(let e=0;e<t;e++){const n=this.point.events[e];if(void 0===n.segment.consumedBy)for(let r=e+1;r<t;r++){const t=this.point.events[r];void 0===t.consumedBy&&(n.otherSE.point.events===t.otherSE.point.events&&n.segment.consume(t.segment))}}}getAvailableLinkedEvents(){const t=[];for(let e=0,n=this.point.events.length;e<n;e++){const n=this.point.events[e];n!==this&&!n.segment.ringOut&&n.segment.isInResult()&&t.push(n)}return t}getLeftmostComparator(t){const e=new Map,n=n=>{const r=n.otherSE;e.set(n,{sine:z(this.point,t.point,r.point),cosine:B(this.point,t.point,r.point)})};return(t,r)=>{e.has(t)||n(t),e.has(r)||n(r);const{sine:i,cosine:o}=e.get(t),{sine:s,cosine:l}=e.get(r);return i>=0&&s>=0?o<l?1:o>l?-1:0:i<0&&s<0?o<l?-1:o>l?1:0:s<i?-1:s>i?1:0}}}let C=0;class F{static compare(t,e){const n=t.leftSE.point.x,r=e.leftSE.point.x,i=t.rightSE.point.x,o=e.rightSE.point.x;if(o<n)return 1;if(i<r)return-1;const s=t.leftSE.point.y,l=e.leftSE.point.y,h=t.rightSE.point.y,u=e.rightSE.point.y;if(n<r){if(l<s&&l<h)return 1;if(l>s&&l>h)return-1;const n=t.comparePoint(e.leftSE.point);if(n<0)return 1;if(n>0)return-1;const r=e.comparePoint(t.rightSE.point);return 0!==r?r:-1}if(n>r){if(s<l&&s<u)return-1;if(s>l&&s>u)return 1;const n=e.comparePoint(t.leftSE.point);if(0!==n)return n;const r=t.comparePoint(e.rightSE.point);return r<0?1:r>0?-1:1}if(s<l)return-1;if(s>l)return 1;if(i<o){const n=e.comparePoint(t.rightSE.point);if(0!==n)return n}if(i>o){const n=t.comparePoint(e.rightSE.point);if(n<0)return 1;if(n>0)return-1}if(i!==o){const t=h-s,e=i-n,f=u-l,c=o-r;if(t>e&&f<c)return 1;if(t<e&&f>c)return-1}return i>o?1:i<o||h<u?-1:h>u?1:t.id<e.id?-1:t.id>e.id?1:0}constructor(t,e,n,r){this.id=++C,this.leftSE=t,t.segment=this,t.otherSE=e,this.rightSE=e,e.segment=this,e.otherSE=t,this.rings=n,this.windings=r}static fromRing(t,e,n){let r,i,o;const s=q.comparePoints(t,e);if(s<0)r=t,i=e,o=1;else{if(!(s>0))throw new Error(`Tried to create degenerate segment at [${t.x}, ${t.y}]`);r=e,i=t,o=-1}const l=new q(r,!0),h=new q(i,!1);return new F(l,h,[n],[o])}replaceRightSE(t){this.rightSE=t,this.rightSE.segment=this,this.rightSE.otherSE=this.leftSE,this.leftSE.otherSE=this.rightSE}bbox(){const t=this.leftSE.point.y,e=this.rightSE.point.y;return{ll:{x:this.leftSE.point.x,y:t<e?t:e},ur:{x:this.rightSE.point.x,y:t>e?t:e}}}vector(){return{x:this.rightSE.point.x-this.leftSE.point.x,y:this.rightSE.point.y-this.leftSE.point.y}}isAnEndpoint(t){return t.x===this.leftSE.point.x&&t.y===this.leftSE.point.y||t.x===this.rightSE.point.x&&t.y===this.rightSE.point.y}comparePoint(t){if(this.isAnEndpoint(t))return 0;const e=this.leftSE.point,n=this.rightSE.point,r=this.vector();if(e.x===n.x)return t.x===e.x?0:t.x<e.x?1:-1;const i=(t.y-e.y)/r.y,o=e.x+i*r.x;if(t.x===o)return 0;const s=(t.x-e.x)/r.x,l=e.y+s*r.y;return t.y===l?0:t.y<l?-1:1}getIntersection(t){const e=this.bbox(),n=t.bbox(),r=p(e,n);if(null===r)return null;const i=this.leftSE.point,o=this.rightSE.point,s=t.leftSE.point,l=t.rightSE.point,h=c(e,s)&&0===this.comparePoint(s),u=c(n,i)&&0===t.comparePoint(i),f=c(e,l)&&0===this.comparePoint(l),g=c(n,o)&&0===t.comparePoint(o);if(u&&h)return g&&!f?o:!g&&f?l:null;if(u)return f&&i.x===l.x&&i.y===l.y?null:i;if(h)return g&&o.x===s.x&&o.y===s.y?null:s;if(g&&f)return null;if(g)return o;if(f)return l;const a=((t,e,n,r)=>{if(0===e.x)return T(n,r,t.x);if(0===r.x)return T(t,e,n.x);if(0===e.y)return G(n,r,t.y);if(0===r.y)return G(t,e,n.y);const i=O(e,r);if(0==i)return null;const o={x:n.x-t.x,y:n.y-t.y},s=O(o,e)/i,l=O(o,r)/i;return{x:(t.x+l*e.x+(n.x+s*r.x))/2,y:(t.y+l*e.y+(n.y+s*r.y))/2}})(i,this.vector(),s,t.vector());return null===a?null:c(r,a)?b.round(a.x,a.y):null}split(t){const e=[],n=void 0!==t.events,r=new q(t,!0),i=new q(t,!1),o=this.rightSE;this.replaceRightSE(i),e.push(i),e.push(r);const s=new F(r,o,this.rings.slice(),this.windings.slice());return q.comparePoints(s.leftSE.point,s.rightSE.point)>0&&s.swapEvents(),q.comparePoints(this.leftSE.point,this.rightSE.point)>0&&this.swapEvents(),n&&(r.checkForConsuming(),i.checkForConsuming()),e}swapEvents(){const t=this.rightSE;this.rightSE=this.leftSE,this.leftSE=t,this.leftSE.isLeft=!0,this.rightSE.isLeft=!1;for(let t=0,e=this.windings.length;t<e;t++)this.windings[t]*=-1}consume(t){let e=this,n=t;for(;e.consumedBy;)e=e.consumedBy;for(;n.consumedBy;)n=n.consumedBy;const r=F.compare(e,n);if(0!==r){if(r>0){const t=e;e=n,n=t}if(e.prev===n){const t=e;e=n,n=t}for(let t=0,r=n.rings.length;t<r;t++){const r=n.rings[t],i=n.windings[t],o=e.rings.indexOf(r);-1===o?(e.rings.push(r),e.windings.push(i)):e.windings[o]+=i}n.rings=null,n.windings=null,n.consumedBy=e,n.leftSE.consumedBy=e.leftSE,n.rightSE.consumedBy=e.rightSE}}prevInResult(){return void 0!==this._prevInResult||(this.prev?this.prev.isInResult()?this._prevInResult=this.prev:this._prevInResult=this.prev.prevInResult():this._prevInResult=null),this._prevInResult}beforeState(){if(void 0!==this._beforeState)return this._beforeState;if(this.prev){const t=this.prev.consumedBy||this.prev;this._beforeState=t.afterState()}else this._beforeState={rings:[],windings:[],multiPolys:[]};return this._beforeState}afterState(){if(void 0!==this._afterState)return this._afterState;const t=this.beforeState();this._afterState={rings:t.rings.slice(0),windings:t.windings.slice(0),multiPolys:[]};const e=this._afterState.rings,n=this._afterState.windings,r=this._afterState.multiPolys;for(let t=0,r=this.rings.length;t<r;t++){const r=this.rings[t],i=this.windings[t],o=e.indexOf(r);-1===o?(e.push(r),n.push(i)):n[o]+=i}const i=[],o=[];for(let t=0,r=e.length;t<r;t++){if(0===n[t])continue;const r=e[t],s=r.poly;if(-1===o.indexOf(s))if(r.isExterior)i.push(s);else{-1===o.indexOf(s)&&o.push(s);const t=i.indexOf(r.poly);-1!==t&&i.splice(t,1)}}for(let t=0,e=i.length;t<e;t++){const e=i[t].multiPoly;-1===r.indexOf(e)&&r.push(e)}return this._afterState}isInResult(){if(this.consumedBy)return!1;if(void 0!==this._isInResult)return this._isInResult;const t=this.beforeState().multiPolys,e=this.afterState().multiPolys;switch(H.type){case"union":{const n=0===t.length,r=0===e.length;this._isInResult=n!==r;break}case"intersection":{let n,r;t.length<e.length?(n=t.length,r=e.length):(n=e.length,r=t.length),this._isInResult=r===H.numMultiPolys&&n<r;break}case"xor":{const n=Math.abs(t.length-e.length);this._isInResult=n%2==1;break}case"difference":{const n=t=>1===t.length&&t[0].isSubject;this._isInResult=n(t)!==n(e);break}default:throw new Error(`Unrecognized operation type found ${H.type}`)}return this._isInResult}}class j{constructor(t,e,n){if(!Array.isArray(t)||0===t.length)throw new Error("Input geometry is not a valid Polygon or MultiPolygon");if(this.poly=e,this.isExterior=n,this.segments=[],"number"!=typeof t[0][0]||"number"!=typeof t[0][1])throw new Error("Input geometry is not a valid Polygon or MultiPolygon");const r=b.round(t[0][0],t[0][1]);this.bbox={ll:{x:r.x,y:r.y},ur:{x:r.x,y:r.y}};let i=r;for(let e=1,n=t.length;e<n;e++){if("number"!=typeof t[e][0]||"number"!=typeof t[e][1])throw new Error("Input geometry is not a valid Polygon or MultiPolygon");let n=b.round(t[e][0],t[e][1]);n.x===i.x&&n.y===i.y||(this.segments.push(F.fromRing(i,n,this)),n.x<this.bbox.ll.x&&(this.bbox.ll.x=n.x),n.y<this.bbox.ll.y&&(this.bbox.ll.y=n.y),n.x>this.bbox.ur.x&&(this.bbox.ur.x=n.x),n.y>this.bbox.ur.y&&(this.bbox.ur.y=n.y),i=n)}r.x===i.x&&r.y===i.y||this.segments.push(F.fromRing(i,r,this))}getSweepEvents(){const t=[];for(let e=0,n=this.segments.length;e<n;e++){const n=this.segments[e];t.push(n.leftSE),t.push(n.rightSE)}return t}}class U{constructor(t,e){if(!Array.isArray(t))throw new Error("Input geometry is not a valid Polygon or MultiPolygon");this.exteriorRing=new j(t[0],this,!0),this.bbox={ll:{x:this.exteriorRing.bbox.ll.x,y:this.exteriorRing.bbox.ll.y},ur:{x:this.exteriorRing.bbox.ur.x,y:this.exteriorRing.bbox.ur.y}},this.interiorRings=[];for(let e=1,n=t.length;e<n;e++){const n=new j(t[e],this,!1);n.bbox.ll.x<this.bbox.ll.x&&(this.bbox.ll.x=n.bbox.ll.x),n.bbox.ll.y<this.bbox.ll.y&&(this.bbox.ll.y=n.bbox.ll.y),n.bbox.ur.x>this.bbox.ur.x&&(this.bbox.ur.x=n.bbox.ur.x),n.bbox.ur.y>this.bbox.ur.y&&(this.bbox.ur.y=n.bbox.ur.y),this.interiorRings.push(n)}this.multiPoly=e}getSweepEvents(){const t=this.exteriorRing.getSweepEvents();for(let e=0,n=this.interiorRings.length;e<n;e++){const n=this.interiorRings[e].getSweepEvents();for(let e=0,r=n.length;e<r;e++)t.push(n[e])}return t}}class Y{constructor(t,e){if(!Array.isArray(t))throw new Error("Input geometry is not a valid Polygon or MultiPolygon");try{"number"==typeof t[0][0][0]&&(t=[t])}catch(t){}this.polys=[],this.bbox={ll:{x:Number.POSITIVE_INFINITY,y:Number.POSITIVE_INFINITY},ur:{x:Number.NEGATIVE_INFINITY,y:Number.NEGATIVE_INFINITY}};for(let e=0,n=t.length;e<n;e++){const n=new U(t[e],this);n.bbox.ll.x<this.bbox.ll.x&&(this.bbox.ll.x=n.bbox.ll.x),n.bbox.ll.y<this.bbox.ll.y&&(this.bbox.ll.y=n.bbox.ll.y),n.bbox.ur.x>this.bbox.ur.x&&(this.bbox.ur.x=n.bbox.ur.x),n.bbox.ur.y>this.bbox.ur.y&&(this.bbox.ur.y=n.bbox.ur.y),this.polys.push(n)}this.isSubject=e}getSweepEvents(){const t=[];for(let e=0,n=this.polys.length;e<n;e++){const n=this.polys[e].getSweepEvents();for(let e=0,r=n.length;e<r;e++)t.push(n[e])}return t}}class V{static factory(t){const e=[];for(let n=0,r=t.length;n<r;n++){const r=t[n];if(!r.isInResult()||r.ringOut)continue;let i=null,o=r.leftSE,s=r.rightSE;const l=[o],h=o.point,u=[];for(;i=o,o=s,l.push(o),o.point!==h;)for(;;){const t=o.getAvailableLinkedEvents();if(0===t.length){const t=l[0].point,e=l[l.length-1].point;throw new Error(`Unable to complete output ring starting at [${t.x}, ${t.y}]. Last matching segment found ends at [${e.x}, ${e.y}].`)}if(1===t.length){s=t[0].otherSE;break}let n=null;for(let t=0,e=u.length;t<e;t++)if(u[t].point===o.point){n=t;break}if(null!==n){const t=u.splice(n)[0],r=l.splice(t.index);r.unshift(r[0].otherSE),e.push(new V(r.reverse()));continue}u.push({index:l.length,point:o.point});const r=o.getLeftmostComparator(i);s=t.sort(r)[0].otherSE;break}e.push(new V(l))}return e}constructor(t){this.events=t;for(let e=0,n=t.length;e<n;e++)t[e].segment.ringOut=this;this.poly=null}getGeom(){let t=this.events[0].point;const e=[t];for(let n=1,r=this.events.length-1;n<r;n++){const r=this.events[n].point,i=this.events[n+1].point;0!==$(r,t,i)&&(e.push(r),t=r)}if(1===e.length)return null;const n=e[0],r=e[1];0===$(n,t,r)&&e.shift(),e.push(e[0]);const i=this.isExteriorRing()?1:-1,o=this.isExteriorRing()?0:e.length-1,s=this.isExteriorRing()?e.length:-1,l=[];for(let t=o;t!=s;t+=i)l.push([e[t].x,e[t].y]);return l}isExteriorRing(){if(void 0===this._isExteriorRing){const t=this.enclosingRing();this._isExteriorRing=!t||!t.isExteriorRing()}return this._isExteriorRing}enclosingRing(){return void 0===this._enclosingRing&&(this._enclosingRing=this._calcEnclosingRing()),this._enclosingRing}_calcEnclosingRing(){let t=this.events[0];for(let e=1,n=this.events.length;e<n;e++){const n=this.events[e];q.compare(t,n)>0&&(t=n)}let e=t.segment.prevInResult(),n=e?e.prevInResult():null;for(;;){if(!e)return null;if(!n)return e.ringOut;if(n.ringOut!==e.ringOut)return n.ringOut.enclosingRing()!==e.ringOut?e.ringOut:e.ringOut.enclosingRing();e=n.prevInResult(),n=e?e.prevInResult():null}}}class X{constructor(t){this.exteriorRing=t,t.poly=this,this.interiorRings=[]}addInterior(t){this.interiorRings.push(t),t.poly=this}getGeom(){const t=[this.exteriorRing.getGeom()];if(null===t[0])return null;for(let e=0,n=this.interiorRings.length;e<n;e++){const n=this.interiorRings[e].getGeom();null!==n&&t.push(n)}return t}}class Q{constructor(t){this.rings=t,this.polys=this._composePolys(t)}getGeom(){const t=[];for(let e=0,n=this.polys.length;e<n;e++){const n=this.polys[e].getGeom();null!==n&&t.push(n)}return t}_composePolys(t){const e=[];for(let n=0,r=t.length;n<r;n++){const r=t[n];if(!r.poly)if(r.isExteriorRing())e.push(new X(r));else{const t=r.enclosingRing();t.poly||e.push(new X(t)),t.poly.addInterior(r)}}return e}}class W{constructor(t){let e=arguments.length>1&&void 0!==arguments[1]?arguments[1]:F.compare;this.queue=t,this.tree=new l(e),this.segments=[]}process(t){const e=t.segment,n=[];if(t.consumedBy)return t.isLeft?this.queue.remove(t.otherSE):this.tree.remove(e),n;const r=t.isLeft?this.tree.add(e):this.tree.find(e);if(!r)throw new Error(`Unable to find segment #${e.id} [${e.leftSE.point.x}, ${e.leftSE.point.y}] -> [${e.rightSE.point.x}, ${e.rightSE.point.y}] in SweepLine tree.`);let i,o,s=r,l=r;for(;void 0===i;)s=this.tree.prev(s),null===s?i=null:void 0===s.key.consumedBy&&(i=s.key);for(;void 0===o;)l=this.tree.next(l),null===l?o=null:void 0===l.key.consumedBy&&(o=l.key);if(t.isLeft){let r=null;if(i){const t=i.getIntersection(e);if(null!==t&&(e.isAnEndpoint(t)||(r=t),!i.isAnEndpoint(t))){const e=this._splitSafely(i,t);for(let t=0,r=e.length;t<r;t++)n.push(e[t])}}let s=null;if(o){const t=o.getIntersection(e);if(null!==t&&(e.isAnEndpoint(t)||(s=t),!o.isAnEndpoint(t))){const e=this._splitSafely(o,t);for(let t=0,r=e.length;t<r;t++)n.push(e[t])}}if(null!==r||null!==s){let t=null;if(null===r)t=s;else if(null===s)t=r;else{t=q.comparePoints(r,s)<=0?r:s}this.queue.remove(e.rightSE),n.push(e.rightSE);const i=e.split(t);for(let t=0,e=i.length;t<e;t++)n.push(i[t])}n.length>0?(this.tree.remove(e),n.push(t)):(this.segments.push(e),e.prev=i)}else{if(i&&o){const t=i.getIntersection(o);if(null!==t){if(!i.isAnEndpoint(t)){const e=this._splitSafely(i,t);for(let t=0,r=e.length;t<r;t++)n.push(e[t])}if(!o.isAnEndpoint(t)){const e=this._splitSafely(o,t);for(let t=0,r=e.length;t<r;t++)n.push(e[t])}}}this.tree.remove(e)}return n}_splitSafely(t,e){this.tree.remove(t);const n=t.rightSE;this.queue.remove(n);const r=t.split(e);return r.push(n),void 0===t.consumedBy&&this.tree.add(t),r}}const Z="undefined"!=typeof process&&process.env.POLYGON_CLIPPING_MAX_QUEUE_SIZE||1e6,D="undefined"!=typeof process&&process.env.POLYGON_CLIPPING_MAX_SWEEPLINE_SEGMENTS||1e6;const H=new class{run(t,e,n){H.type=t,b.reset();const r=[new Y(e,!0)];for(let t=0,e=n.length;t<e;t++)r.push(new Y(n[t],!1));if(H.numMultiPolys=r.length,"difference"===H.type){const t=r[0];let e=1;for(;e<r.length;)null!==p(r[e].bbox,t.bbox)?e++:r.splice(e,1)}if("intersection"===H.type)for(let t=0,e=r.length;t<e;t++){const e=r[t];for(let n=t+1,i=r.length;n<i;n++)if(null===p(e.bbox,r[n].bbox))return[]}const i=new l(q.compare);for(let t=0,e=r.length;t<e;t++){const e=r[t].getSweepEvents();for(let t=0,n=e.length;t<n;t++)if(i.insert(e[t]),i.size>Z)throw new Error("Infinite loop when putting segment endpoints in a priority queue (queue size too big).")}const o=new W(i);let s=i.size,h=i.pop();for(;h;){const t=h.key;if(i.size===s){const e=t.segment;throw new Error(`Unable to pop() ${t.isLeft?"left":"right"} SweepEvent [${t.point.x}, ${t.point.y}] from segment #${e.id} [${e.leftSE.point.x}, ${e.leftSE.point.y}] -> [${e.rightSE.point.x}, ${e.rightSE.point.y}] from queue.`)}if(i.size>Z)throw new Error("Infinite loop when passing sweep line over endpoints (queue size too big).");if(o.segments.length>D)throw new Error("Infinite loop when passing sweep line over endpoints (too many sweep line segments).");const e=o.process(t);for(let t=0,n=e.length;t<n;t++){const n=e[t];void 0===n.consumedBy&&i.insert(n)}s=i.size,h=i.pop()}b.reset();const u=V.factory(o.segments);return new Q(u).getGeom()}};var J={union:function(t){for(var e=arguments.length,n=new Array(e>1?e-1:0),r=1;r<e;r++)n[r-1]=arguments[r];return H.run("union",t,n)},intersection:function(t){for(var e=arguments.length,n=new Array(e>1?e-1:0),r=1;r<e;r++)n[r-1]=arguments[r];return H.run("intersection",t,n)},xor:function(t){for(var e=arguments.length,n=new Array(e>1?e-1:0),r=1;r<e;r++)n[r-1]=arguments[r];return H.run("xor",t,n)},difference:function(t){for(var e=arguments.length,n=new Array(e>1?e-1:0),r=1;r<e;r++)n[r-1]=arguments[r];return H.run("difference",t,n)}};return J}));

/* 階段の加工図（回り階段の柱の欠き・回りの段板）— 見積即答CAD の別ファイル。本体とは分けて、加工図（kakou.js）と一緒に後から読み込む。
   CAD-1199（翔伍 12/18「周りの段板を柱に差し込むために欠く柱の欠き寸法」「絵だけみて、あーここはなんぼ欠くんだと分かる様に」
   「寸法は欠く角から全て追って」「45度の頂点までの寸法」「段板の寸法も。ささらの厚み・差し込む深さ。カット寸法と化粧からの寸法に気をつける」
   「ひな壇などボードに当てる仕上げにも」「ピッタリの寸法で。逃げは作る人が勝手に見る」）
   ・図面の階段（S.tenken の stair）から、回りの柱ごとに：K-03 柱の欠き（上から見た図）／K-04 柱の欠き（展開図・高さ）／K-05 回りの段板
   ・決める事は S.kd1199（選び直した物だけ）。図面集の図の下の［階段の納めを選ぶ］［1段ずつ大きく見る］
   ・形の計算は上の polygon-clipping（MIT）を使う。柱の欠きと段板は、同じ計算から出す（数字がずれない） */
(function(){
  "use strict";
  if (window.KAIDAN) return;
  var PC = window.polygonClipping;
  var HP = 52.5, BD = 12.5, MW = 910, BIG = 3000, TD0 = 227.5;
  var DEF = { conv: "kekomi", kk: "ura", soto: "board", T: 30, p: 20, t: 9, d: 15, st: 21, sd: 11, fin: 12 };
  var LIM = { T: [15, 60], p: [0, 40], t: [3, 30], d: [5, 40], st: [9, 45], sd: [3, 30], fin: [0, 40] };
  /* CAD-1202：巻物（makimono.html）からも使う。巻物は家の記録 S を持たないので、use() で渡された入れ物（kd1199 と save）を使う */
  var ST = null;
  /* CAD-1208：階の高さは正本（kaidaka1208＝天井高＋ふところ＋胴差＋床40。矩計図・柱と同じ）。巻物から使う時（ST＝巻物の入れ物）は、入れ物の数字で今まで通り */
  function kdH1208(s){ try { if (!ST && typeof kaidaka1208 === "function"){ var v = kaidaka1208(); if (v > 1500) return v; } } catch(e){} return (+s.ch || 2400) + (+s.dosa || 240); }
  function st(){ if (ST) return ST; try { return (typeof S !== "undefined" && S && !(S instanceof Element)) ? S : null; } catch(e){ return null; } }
  function conf(){
    var s = (st() && st().kd1199) || {}, c = {}, k;
    for (k in DEF) c[k] = DEF[k];
    if (s.conv === "hana") c.conv = "hana";
    if (s.kk === "omote") c.kk = "omote";
    if (s.soto === "jika" || s.soto === "ate") c.soto = s.soto;
    for (k in LIM){ var v = +s[k]; if (s[k] != null && s[k] !== "" && isFinite(v) && v >= LIM[k][0] && v <= LIM[k][1]) c[k] = v; }
    if (c.sd > c.st - 3) c.sd = Math.max(3, c.st - 3);   /* ささらを突き抜けない */
    return c;
  }
  function fm(x){ var r = Math.round(x * 10) / 10; if (Math.abs(r) < 0.05) r = 0; return String(r); }
  function fi(x){ var r = Math.round(x * 10) / 10; return Math.abs(r - Math.round(r)) < 0.05 ? Math.round(r).toLocaleString("ja-JP") : r.toLocaleString("ja-JP", { maximumFractionDigits: 1 }); }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function rad(d){ return d * Math.PI / 180; }

  /* ---------- 図面の階段 → 回りの柱 ---------- */
  function stairs(){
    var s = st(), out = [], seen = {}; if (!s) return out;
    var add = function(list){ (list || []).forEach(function(o){ if (!o || o.k !== "stair") return; var k = Math.round(o.x || 0) + "," + Math.round(o.y || 0) + "," + (o.dir || "n"); if (seen[k]) return; seen[k] = 1; out.push(o); }); };
    try { if (Array.isArray(s.fl) && s.fl.length){ s.fl.forEach(function(f, i){ add(i === (s.fi || 0) ? s.tenken : (f && f.snap && f.snap.tenken)); }); } else add(s.tenken); } catch(e){ add(s.tenken); }
    return out;
  }
  function posts(){
    var out = [], A = window.__st306, s = st(); if (!A || !s) return out;
    stairs().forEach(function(o, si){
      var c = null, parts, H = +o.kh || kdH1208(s);
      try { if (typeof stairCount750 === "function") c = stairCount750(o, H); } catch(e){}
      parts = (c && Array.isArray(c.parts) && c.parts.length) ? c.parts : A.partsOf(o);
      var tot = 0; parts.forEach(function(q){ tot += q.t === "m" ? (q.kind || 0) : (q.n || 0); });
      var n = (c && c.n > 0 && c.n === tot + 1) ? c.n : tot + 1, riser = H / n, j = 0;
      for (var i = 0; i < parts.length; i++){
        var q = parts[i]; if (q.t !== "m"){ j += (q.n || 0); continue; }
        var g = { si: si, dir: q.dir === "R" ? "R" : "L", kinds: [q.kind || 3], j0: j, prevS: !!(parts[i - 1] && parts[i - 1].t === "s" && parts[i - 1].n > 0), riser: riser, n: n, H: H };
        var m2 = i + 1; while (m2 < parts.length && parts[m2].t === "s" && !(parts[m2].n > 0)) m2++;
        var e = i; if (m2 < parts.length && parts[m2].t === "m" && (parts[m2].dir === "R" ? "R" : "L") === g.dir){ g.kinds.push(parts[m2].kind || 3); e = m2; }
        g.kinds.forEach(function(k){ j += k; });
        g.nextS = !!(parts[e + 1] && parts[e + 1].t === "s" && parts[e + 1].n > 0);
        /* CAD-1205：ささらの刻み用に、前後の直線の段数と踏面（CAD の直線の1段＝227.5 か、段数を割り振った時の td） */
        g.nA = g.prevS ? (parts[i - 1].n || 0) : 0; g.tdA = g.prevS ? (+parts[i - 1].td || TD0) : TD0;
        g.nB = g.nextS ? (parts[e + 1].n || 0) : 0; g.tdB = g.nextS ? (+parts[e + 1].td || TD0) : TD0;
        g.shareA = g.prevS && !!(parts[i - 2] && parts[i - 2].t === "m"); g.shareB = g.nextS && !!(parts[e + 2] && parts[e + 2].t === "m");   /* 2つの回りの間の直線（同じ壁） */
        i = e;
        if (g.kinds.some(function(k){ return k >= 2; })) out.push(g);
      }
    });
    return out;
  }

  /* ---------- 形の計算（柱の芯が原点・正面が＋y・下の直線側が−x。右廻りの形で計算して、左廻りは絵を左右に返す） ---------- */
  function clipHP(poly, a, b, c){
    var out = [];
    for (var i = 0; i < poly.length; i++){
      var A = poly[i], B = poly[(i + 1) % poly.length], fa = a * A[0] + b * A[1] - c, fb = a * B[0] + b * B[1] - c;
      if (fa <= 0) out.push(A);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)){ var t = fa / (fa - fb); out.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]); }
    }
    return out;
  }
  function segInt(A, B, hps){
    var t0 = 0, t1 = 1;
    for (var i = 0; i < hps.length; i++){
      var a = hps[i][0], b = hps[i][1], c = hps[i][2], fa = a * A[0] + b * A[1] - c, fb = a * B[0] + b * B[1] - c;
      if (Math.abs(fb - fa) < 1e-9){ if (fa > 1e-9) return null; continue; }
      var tt = -fa / (fb - fa);
      if (fb - fa > 0) t1 = Math.min(t1, tt); else t0 = Math.max(t0, tt);
    }
    return t1 - t0 > 1e-6 ? [t0, t1] : null;
  }
  function biggest(mp){ var best = null, ba = -1; (mp || []).forEach(function(pl){ var r = pl[0], a = 0; for (var i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; a = Math.abs(a); if (a > ba){ ba = a; best = r; } }); return best ? best.slice(0, -1) : null; }
  function build(post, C){
    var h = HP, d = C.d, ura = C.kk !== "omote";
    var f = C.conv === "kekomi" ? C.p + C.t / 2 : 0;
    var b = C.conv === "kekomi" ? (ura ? C.t / 2 : -C.t / 2) : (ura ? C.p + C.t : C.p);
    var A = [180]; post.kinds.forEach(function(k){ for (var i = 1; i <= k; i++) A.push(A[A.length - 1] - 90 / k); });
    var n = A.length - 1, sweep = 90 * post.kinds.length, aN = rad(A[n]), list = [], k;
    if (post.prevS) list.push({ k: 0, nm: "下の直線", lb: "下", step: post.j0, straight: true, hps: [[0, 1, b], [1, 0, -(h - d)]] });
    for (k = 1; k <= n; k++){
      var a1 = rad(A[k - 1]), a2 = rad(A[k]), am = (a1 + a2) / 2;
      list.push({ k: k, nm: "回り" + k, lb: String(k), step: post.j0 + k, a1: a1, a2: a2, D: A[k - 1] - A[k],
        hps: [[-Math.sin(a1), Math.cos(a1), f], [Math.sin(a2), -Math.cos(a2), b], [-Math.cos(am), -Math.sin(am), 0]] });
    }
    if (post.nextS) list.push({ k: n + 1, nm: "上の直線", lb: "上", step: post.j0 + n + 1, straight: true, hps: [[-Math.sin(aN), Math.cos(aN), f], [-Math.cos(aN), -Math.sin(aN), -(h - d)]] });
    var sq = [[-h, -h], [h, -h], [h, h], [-h, h]], xr = sweep >= 180 ? h - d : h + 1;
    var inner = [[-h + d, -h - 1], [xr, -h - 1], [xr, h - d], [-h + d, h - d]];
    var Wf = MW - HP, Wk = C.soto === "jika" ? Wf - C.st : C.soto === "ate" ? Wf - BD : Wf - BD - C.st, Wc = C.soto === "ate" ? Wk : Wk + C.sd;
    var bx = function(W){ var xR = sweep >= 180 ? W : BIG; return [[-W, -BIG], [xR, -BIG], [xR, W], [-W, W]]; };
    var faces = [
      { id: "L", nm: "下の直線側の面", sh: "下の直線側", A: [-h, h], B: [-h, -h], n: [-1, 0] },
      { id: "F", nm: "正面", sh: "正面", A: [-h, h], B: [h, h], n: [0, 1] }
    ];
    if (sweep >= 180) faces.push({ id: "R", nm: "上の直線側の面", sh: "上の直線側", A: [h, h], B: [h, -h], n: [1, 0] });
    list.forEach(function(t){
      var w = [[-BIG, -BIG], [BIG, -BIG], [BIG, BIG], [-BIG, BIG]];
      t.hps.forEach(function(q){ w = clipHP(w, q[0], q[1], q[2]); });
      t.wedge = w; t.top = t.step * post.riser; t.bot = t.top - C.T;
      t.pocket = w.length > 2 ? PC.difference(PC.intersection([w], [sq]), [inner]) : [];
      if (!t.straight && w.length > 2){
        t.cut = biggest(PC.difference(PC.intersection([w], [bx(Wc)]), [inner]));
        t.kesho = biggest(PC.difference(PC.intersection([w], [bx(Wk)]), [sq]));
      }
      t.faces = {};
      faces.forEach(function(F){ var s = segInt(F.A, F.B, t.hps); if (!s || (s[1] - s[0]) * 2 * h < 0.05) return; t.faces[F.id] = { a: s[0] * 2 * h, b: s[1] * 2 * h }; });
    });
    return { list: list, faces: faces, sq: sq, inner: inner, h: h, n: n, f: f, b: b, A: A, sweep: sweep, Wf: Wf, Wk: Wk, Wc: Wc, m: post.dir === "R" ? 1 : -1 };
  }

  /* ---------- 描く道具（図面集の紙＝sheet／画面で大きく見る＝direct で、同じ絵を出す。単位は紙の上のmm） ---------- */
  function mkR(sheet, kx){
    var R = { k: kx || 1 };
    R.fh = function(fs){ return Math.max(1.8, Math.min(4.2, fs * R.k * 0.3)); };
    R.sw = function(w){ return sheet ? w : Math.max(0.13, Math.min(0.5, w * 0.27)); };
    R.tx = function(x, y, t, fs, anc, col, bold){ var f = R.fh(fs);
      return '<text x="' + x.toFixed(2) + '" y="' + (y + f * 0.36).toFixed(2) + '" text-anchor="' + (anc || "middle") + '" style="font-size:' + (sheet ? (fs * R.k).toFixed(2) : f.toFixed(2)) + 'px;fill:' + (col || "#111") + (bold ? ";font-weight:700" : "") + (sheet ? "" : ";paint-order:stroke;stroke:#fff;stroke-width:0.5px;stroke-linejoin:round") + '">' + esc(t) + '</text>'; };
    R.ln = function(x1, y1, x2, y2, w, dash, col){ return '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" stroke="' + (col || "#111") + '" stroke-width="' + R.sw(w || 0.8) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + '/>'; };
    R.path = function(d, fill, col, w, dash){ return '<path d="' + d + '" fill="' + (fill || "none") + '" stroke="' + (col || "none") + '" stroke-width="' + R.sw(w || 0.8) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + ' stroke-linejoin="round"/>'; };
    R.rect = function(x, y, w, h, fill, col, sw, dash){ return '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + Math.max(0, w).toFixed(2) + '" height="' + Math.max(0, h).toFixed(2) + '" fill="' + (fill || "none") + '" stroke="' + (col || "none") + '" stroke-width="' + R.sw(sw || 0.8) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + '/>'; };
    return R;
  }
  function tw(t, f){ var w = 0; for (var i = 0; i < t.length; i++) w += /[ -~]/.test(t.charAt(i)) ? 0.6 * f : f; return w; }
  function Placer(){ this.b = []; }
  Placer.prototype.box = function(x, y, t, f, anc){ var w = tw(t, f), x0 = anc === "end" ? x - w : anc === "start" ? x : x - w / 2; return [x0, y - f * 0.55, x0 + w, y + f * 0.55]; };
  Placer.prototype.free = function(bb){ for (var i = 0; i < this.b.length; i++){ var q = this.b[i]; if (bb[0] < q[2] + 0.5 && q[0] < bb[2] + 0.5 && bb[1] < q[3] + 0.25 && q[1] < bb[3] + 0.25) return false; } return true; };
  Placer.prototype.add = function(bb){ this.b.push(bb); };
  /* 字を置く（重なる時は、軸に沿ってずらして細い線でつなぐ） */
  function place(R, pl, q, sn, txt, fs, col, bold, rot){
    if (rot){   /* 寸法線に直角に書く（目盛りが詰んでいる所）。下向きの軸だけ */
      var f0 = R.fh(fs), w0 = tw(txt, f0), K0 = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9, 10, -10], xx = q[0], b0 = null, k1 = 0, y1 = q[1] + 1.0;
      for (var j = 0; j < K0.length; j++){ xx = q[0] + K0[j] * f0 * 0.42; b0 = [xx - f0 * 0.55, y1, xx + f0 * 0.55, y1 + w0]; if (pl.free(b0)){ k1 = K0[j]; break; } }
      pl.add(b0);
      var o0 = k1 ? R.ln(q[0], q[1], xx, y1, 0.4, "", "#666") : "";
      return o0 + R.tx(xx, y1, txt, fs, "end", col, bold).replace("<text ", '<text transform="rotate(-90 ' + xx.toFixed(2) + ' ' + y1.toFixed(2) + ')" ').replace(/ y="[\d.]+"/, ' y="' + (y1 + f0 * 0.36).toFixed(2) + '"');
    }
    var f = R.fh(fs), vert = Math.abs(sn[0]) > 0.5, anc = vert ? (sn[0] < 0 ? "end" : "start") : "middle", gap = 1.1, g = "", K = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8], x, y, bb, ok = false, k0 = 0, tier = 0;
    for (tier = 0; tier < 3 && !ok; tier++){
      for (var i = 0; i < K.length; i++){
        if (vert){ x = q[0] + sn[0] * (gap + tier * 3); y = q[1] + K[i] * f * 0.6 * (1 + tier * 0.4); }
        else { x = q[0] + K[i] * 1.3 * (1 + tier * 0.5); y = q[1] + sn[1] * (gap + f * 0.5 + tier * f * 1.2); }
        bb = pl.box(x, y, txt, f, anc); if (pl.free(bb)){ ok = true; k0 = K[i]; break; }
      }
    }
    tier--; pl.add(bb);
    if (k0 !== 0 || tier > 0) g += R.ln(q[0], q[1], vert ? x : Math.max(bb[0] + 0.4, Math.min(bb[2] - 0.4, q[0])), vert ? y : y - sn[1] * f * 0.5, 0.4, "", "#666");
    return g + R.tx(x, y, txt, fs, anc, col, bold);
  }
  /* 追い寸法：a.P(v)＝値 v の所（物の辺の上）、a.sn＝字を出す向き、a.off＝寸法線までの離れ、a.items＝[{v, txt, col, bold, from, dash}] */
  function axisDims(R, pl, a){
    var g = "", it = a.items.slice().sort(function(x, y){ return x.v - y.v; }), v0 = it[0].v, v1 = it[it.length - 1].v, sn = a.sn;
    var q = function(v){ var p = a.P(v); return [p[0] + sn[0] * a.off, p[1] + sn[1] * a.off]; };
    var q0 = q(v0), q1 = q(v1); g += R.ln(q0[0], q0[1], q1[0], q1[1], 0.6, "", "#444");
    it.forEach(function(o){ var p = a.P(o.v), qq = q(o.v), fr = o.from || [p[0] + sn[0] * 0.8, p[1] + sn[1] * 0.8];
      g += R.ln(fr[0], fr[1], qq[0] + sn[0] * 0.9, qq[1] + sn[1] * 0.9, 0.4, o.dash || "", o.col || "#777");
      g += R.ln(qq[0] - 0.8, qq[1] + 0.8, qq[0] + 0.8, qq[1] - 0.8, 0.9, "", o.col || "#111"); });
    it.forEach(function(o){ var qq = q(o.v); g += place(R, pl, [qq[0] + sn[0] * 0.9, qq[1] + sn[1] * 0.9], sn, o.txt, a.fs || 8, o.col, o.bold, a.rot); });
    return g;
  }
  var CO = { cut: "#9A5B00", cutF: "#F8DDB0", apex: "#1565C0", tread: "#E3F0FB", treadS: "#6FA8DC", wall: "#E6E3DC", post: "#FBFAF6" };
  function ringD(r, X, Y){ return "M" + r.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z"; }
  function mpD(mp, X, Y){ return (mp || []).map(function(pl){ return pl.map(function(r){ return ringD(r, X, Y); }).join(""); }).join(""); }

  /* ---------- 柱の欠き：上から見た図（1段ぶん） ---------- */
  function planCell(R, G, t, C, cx, cy, s){
    var h = G.h, d = C.d, m = G.m, g = "", pl = new Placer(), fsD = 8, fsN = 7;
    var X = function(x){ return cx + m * x * s; }, Y = function(y){ return cy - y * s; };
    var mr = 4.5 / s, win = [[-h - mr, -h], [h + mr, -h], [h + mr, h + mr], [-h - mr, h + mr]];
    var walls = [[[-h, -h - mr], [h, -h - mr], [h, -h], [-h, -h]]]; if (G.sweep < 180) walls.push([[h, -h], [h + mr, -h], [h + mr, h], [h, h]]);
    var stub = []; try { stub = PC.difference.apply(PC, [PC.intersection([t.wedge], [win]), [G.inner]].concat(walls.map(function(w){ return [w]; }))); } catch(e){}
    g += R.path(mpD(stub, X, Y), CO.tread, CO.treadS, 0.6);
    walls.forEach(function(w){ g += R.path(ringD(w, X, Y), CO.wall, "none", 0.1); });
    g += R.path(ringD(G.sq, X, Y), CO.post, "#111", 1.0);
    g += R.path(mpD(t.pocket, X, Y), CO.cutF, CO.cut, 1.2);
    /* 面の名前（柱の中に書く） */
    var nmAt = { F: [0, h - d - 4.2 / s, "middle"], L: [-h + d + 1.6 / s, -h * 0.25, m > 0 ? "start" : "end"], R: [h - d - 1.6 / s, -h * 0.62, m > 0 ? "end" : "start"] };
    G.faces.forEach(function(F){ var q = nmAt[F.id], f = R.fh(fsN); pl.add(pl.box(X(q[0]), Y(q[1]), F.sh, f, q[2])); g += R.tx(X(q[0]), Y(q[1]), F.sh, fsN, q[2], "#555"); });
    g += R.tx(X(0), Y(-h) + 2.3, "壁", fsN, "middle", "#555");
    if (G.sweep < 180) g += R.tx(X(h) + m * 2.3, Y(0), "壁", fsN, "middle", "#555");
    var vs = []; (t.pocket || []).forEach(function(pg){ pg.forEach(function(r){ r.slice(0, -1).forEach(function(v){ vs.push(v); }); }); });
    var onOuter = function(v){ return Math.abs(Math.abs(v[0]) - h) < 0.01 || Math.abs(Math.abs(v[1]) - h) < 0.01; };
    var later = [];
    G.faces.forEach(function(F){
      var op = t.faces[F.id]; if (!op) return;
      var L = 2 * h, P0 = function(u){ return [F.A[0] + (F.B[0] - F.A[0]) * u / L, F.A[1] + (F.B[1] - F.A[1]) * u / L]; };
      var sn = [m * F.n[0], -F.n[1]], inw = [-F.n[0], -F.n[1]], items = [{ v: 0, txt: "0" }];
      var has = function(u){ return items.some(function(q){ return Math.abs(q.v - u) < 0.3; }); };
      if (op.a > 0.05) items.push({ v: op.a, txt: fm(op.a), col: CO.cut, bold: true });
      if (!has(op.b)) items.push({ v: op.b, txt: fm(op.b), col: CO.cut, bold: true }); else if (op.b < 0.3){ /* 0 と同じ */ }
      vs.forEach(function(v){
        if (onOuter(v)) return;
        if (!t.hps.some(function(q){ return Math.abs(q[0]) > 1e-6 && Math.abs(q[1]) > 1e-6 && Math.abs(q[0] * v[0] + q[1] * v[1] - q[2]) < 1e-3; })) return;
        var dep = F.n[0] < 0 ? v[0] + h : F.n[0] > 0 ? h - v[0] : h - v[1], u = F.n[1] > 0 ? v[0] + h : h - v[1];
        if (dep < 0.01 || dep > d + 0.01 || has(u)) return;
        g += R.ln(X(v[0]) - 0.7, Y(v[1]) - 0.7, X(v[0]) + 0.7, Y(v[1]) + 0.7, 1.2, "", CO.apex) + R.ln(X(v[0]) - 0.7, Y(v[1]) + 0.7, X(v[0]) + 0.7, Y(v[1]) - 0.7, 1.2, "", CO.apex);
        items.push({ v: u, txt: "頂点" + fm(u) + (Math.abs(dep - d) > 0.3 ? "(深" + fm(dep) + ")" : ""), col: CO.apex, from: [X(v[0]), Y(v[1])], dash: "0.6 0.6" });
      });
      if (!has(L)) items.push({ v: L, txt: fm(L) });
      var a0 = P0(0); g += '<circle cx="' + X(a0[0]).toFixed(2) + '" cy="' + Y(a0[1]).toFixed(2) + '" r="0.75" fill="#111"/>';
      g += axisDims(R, pl, { P: function(u){ var p = P0(u); return [X(p[0]), Y(p[1])]; }, sn: sn, off: 4.6 * R.k, items: items, fs: fsD });
      /* 斜めに切る所：直角の線（点線）から何度振るか */
      [op.a, op.b].forEach(function(u){
        if (u < 0.05 || u > L - 0.05) return;
        var E = P0(u), hp = null; t.hps.forEach(function(q){ if (!hp && Math.abs(q[0] * E[0] + q[1] * E[1] - q[2]) < 1e-3) hp = q; }); if (!hp) return;
        var dir = [hp[1], -hp[0]], nn = Math.hypot(dir[0], dir[1]); dir = [dir[0] / nn, dir[1] / nn];
        var dot = dir[0] * inw[0] + dir[1] * inw[1]; if (dot < 0){ dir = [-dir[0], -dir[1]]; dot = -dot; }
        var ang = Math.acos(Math.min(1, dot)) * 180 / Math.PI; if (ang < 0.5) return;
        var Q = [E[0] + inw[0] * d, E[1] + inw[1] * d];
        g += R.ln(X(E[0]), Y(E[1]), X(Q[0]), Y(Q[1]), 0.5, "0.8 0.6", "#777");
        later.push([[X(Q[0] + inw[0] * 3.4 / s), Y(Q[1] + inw[1] * 3.4 / s)], [m * inw[0], -inw[1]], fm(ang) + "°"]);
      });
    });
    later.forEach(function(q){ var f = R.fh(fsN), sn = q[1], K = [0, 1, 2, 3, 4, 5], x, y, bb;
      for (var i = 0; i < K.length; i++){ x = q[0][0] + sn[0] * K[i] * f * 0.9; y = q[0][1] + sn[1] * K[i] * f * 0.9; bb = pl.box(x, y, q[2], f, "middle"); if (pl.free(bb)) break; }
      pl.add(bb); g += R.tx(x, y, q[2], fsN, "middle", "#444"); });
    return g;
  }
  function stepName(t){ return t.nm + "（下から" + t.step + "段目）"; }

  /* ---------- 全体図（芯々910・回りの所） ---------- */
  function keyPlan(R, G, C, ox, oy, s, sel, wsel){
    var g = "", h = G.h, m = G.m, X = function(x){ return ox + m * x * s; }, Y = function(y){ return oy - y * s; }, big = G.sweep >= 180;
    var xR = big ? MW + HP : 520, yB = -330, W = MW;
    var rc = function(x0, y0, x1, y1, fill, col, sw){ return R.rect(Math.min(X(x0), X(x1)), Math.min(Y(y0), Y(y1)), Math.abs(X(x1) - X(x0)), Math.abs(Y(y1) - Y(y0)), fill, col, sw); };
    g += rc(-W - HP, yB, -W + HP, W + HP, CO.wall) + rc(-W - HP, W - HP, xR, W + HP, CO.wall) + rc(-h, yB, h, -h, CO.wall);
    if (big) g += rc(W - HP, yB, W + HP, W + HP, CO.wall); else g += rc(h, -h, xR, h, CO.wall);
    var inR = [-W + HP, yB, big ? W - HP : xR, W - HP];
    var lbr = function(p0, u, lo, hi, Rc){ var a = lo, b = hi, ck = function(p, q){ if (Math.abs(p) < 1e-12) return q >= 0; var r = q / p; if (p < 0){ if (r > b) return false; if (r > a) a = r; } else { if (r < a) return false; if (r < b) b = r; } return true; };
      if (!(ck(-u[0], p0[0] - Rc[0]) && ck(u[0], Rc[2] - p0[0]) && ck(-u[1], p0[1] - Rc[1]) && ck(u[1], Rc[3] - p0[1]))) return null; return [a, b]; };
    var seg = function(al, de, fromC){ var u = [Math.cos(al), Math.sin(al)], n = [-Math.sin(al), Math.cos(al)], p0 = [n[0] * de, n[1] * de], r = lbr(p0, u, 0, BIG, inR); if (!r) return "";
      var a = r[0]; if (!fromC){ var q = lbr(p0, u, -BIG, BIG, [-h, -h, h, h]); if (q) a = Math.max(a, q[1]); }
      return [p0[0] + u[0] * a, p0[1] + u[1] * a, p0[0] + u[0] * r[1], p0[1] + u[1] * r[1]]; };
    if (sel && sel.wedge){ try { var box = [[inR[0], inR[1]], [inR[2], inR[1]], [inR[2], inR[3]], [inR[0], inR[3]]], sp = PC.difference(PC.intersection([sel.wedge], [box]), [G.sq], [[[-h, yB], [h, yB], [h, -h], [-h, -h]]]); g += R.path(mpD(sp, X, Y), CO.cutF, CO.cut, 0.8); } catch(e){} }
    var bk = C.conv === "kekomi" ? 0 : -(G.b - C.t / 2);
    G.A.forEach(function(deg){ var al = rad(deg), q;
      q = seg(al, bk, false); if (q) g += R.ln(X(q[0]), Y(q[1]), X(q[2]), Y(q[3]), 0.6, "1 0.7", "#666");
      q = seg(al, G.f, false); if (q) g += R.ln(X(q[0]), Y(q[1]), X(q[2]), Y(q[3]), 1.0);
      q = seg(al, 0, true); if (q) g += R.ln(X(q[0]), Y(q[1]), X(q[2]), Y(q[3]), 0.4, "3 0.8 0.5 0.8", CO.apex); });
    var ps = big ? [[-W, 0], [0, 0], [W, 0], [-W, W], [0, W], [W, W]] : [[-W, 0], [0, 0], [-W, W], [0, W]];
    ps.forEach(function(p){ g += rc(p[0] - h, p[1] - h, p[0] + h, p[1] + h, "#fff", "#111", 0.8) + R.ln(X(p[0] - h), Y(p[1] - h), X(p[0] + h), Y(p[1] + h), 0.4) + R.ln(X(p[0] - h), Y(p[1] + h), X(p[0] + h), Y(p[1] - h), 0.4); });
    G.list.forEach(function(t){ var p; if (t.k === 0) p = [-455, -190]; else if (t.k === G.n + 1){ var aN = rad(G.A[G.n]); p = [Math.cos(aN) * 455 + Math.sin(aN) * 190, Math.sin(aN) * 455 - Math.cos(aN) * 190]; } else { var am = (t.a1 + t.a2) / 2, rr = t.D >= 44 ? 560 : 640; p = [Math.cos(am) * rr, Math.sin(am) * rr]; }
      g += R.tx(X(p[0]), Y(p[1]), t.lb, 9, "middle", sel === t ? CO.cut : "#111", true); });
    if (wsel){ var wc = "#E8742C", wx = -W + HP, wy = W - HP, wr = big ? W - HP : xR;
      if (wsel === "L") g += R.ln(X(wx), Y(yB), X(wx), Y(wy), 2.6, "", wc);
      if (wsel === "F") g += R.ln(X(wx), Y(wy), X(wr), Y(wy), 2.6, "", wc);
      if (wsel === "R") g += R.ln(X(W - HP), Y(wy), X(W - HP), Y(yB), 2.6, "", wc); }
    /* 芯々の寸法 */
    var yT = Y(W + HP) - 4.5 * R.k, xs = big ? [-W, 0, W] : [-W, 0];
    g += R.ln(X(xs[0]), yT, X(xs[xs.length - 1]), yT, 0.6, "", "#444");
    xs.forEach(function(x, i){ g += R.ln(X(x), yT - 1, X(x), Y(W + HP) - 0.5, 0.4, "", "#777") + R.ln(X(x) - 0.8, yT + 0.8, X(x) + 0.8, yT - 0.8, 0.9); if (i) g += R.tx((X(xs[i - 1]) + X(x)) / 2, yT - R.fh(7) * 0.75, "910", 7, "middle", "#333"); });
    var xL = (m > 0 ? X(-W - HP) : X(-W - HP)) - m * 4.5 * R.k;
    g += R.ln(xL, Y(W), xL, Y(0), 0.6, "", "#444") + R.ln(xL - 0.8, Y(W) + 0.8, xL + 0.8, Y(W) - 0.8, 0.9) + R.ln(xL - 0.8, Y(0) + 0.8, xL + 0.8, Y(0) - 0.8, 0.9);
    g += R.tx(xL - m * 1.2, Y(W / 2), "910", 7, m > 0 ? "end" : "start", "#333");
    return g;
  }

  /* ---------- 柱の欠き：展開図（柱を外から見て、面を開いて並べた図。高さつき） ---------- */
  function elev(R, post, G, C, x0, y0, w, hgt){
    var g = "", m = G.m, nF = G.faces.length, fs = 7, f = R.fh(fs);
    var zs = []; G.list.forEach(function(t){ zs.push(t.bot, t.top); });
    var zLo = Math.min.apply(null, zs) - 60, zHi = Math.max.apply(null, zs) + 50;
    var marg = 62 * R.k, fw = Math.min(46, (w - marg - 4) / nF), sx = fw / 105, top = y0 + 13 * R.k, sy = Math.min(0.2, (hgt - 13 * R.k - 4) / (zHi - zLo));
    var xs0 = x0 + marg, Z = function(z){ return top + (zHi - z) * sy; };
    /* 外から見た並び：右廻り＝［上の直線側｜正面｜下の直線側］、左廻りはその逆 */
    var order = (nF === 3 ? ["R", "F", "L"] : ["F", "L"]); if (m < 0) order.reverse();
    var xo = {}; order.forEach(function(id, i){ xo[id] = xs0 + i * fw; });
    /* 面の中の横の位置：外から見て、右廻りなら 上の直線側＝右が0／正面＝右が0／下の直線側＝左が0 */
    var UX = function(id, u){ var r = (id === "L") ? u : 105 - u; if (m < 0) r = 105 - r; return xo[id] + r * sx; };
    var nm = {}; G.faces.forEach(function(F){ nm[F.id] = F.nm; });
    order.forEach(function(id){
      g += R.rect(xo[id], Z(zHi), fw, (zHi - zLo) * sy, CO.post, "#111", 0.8);
      g += R.tx(xo[id] + fw / 2, top - 9.2 * R.k, nm[id], 8, "middle", "#111", true);
      var xa = UX(id, 0), xb = UX(id, 105), dr = xb > xa ? 1 : -1;
      g += '<circle cx="' + (xa + dr * 0.9).toFixed(2) + '" cy="' + (top - 2.2 * R.k).toFixed(2) + '" r="0.75" fill="#111"/>';
      g += R.tx(xa + dr * 2.2, top - 2.2 * R.k, "0", fs, dr > 0 ? "start" : "end", "#333") + R.tx(xb - dr * 1, top - 2.2 * R.k, "105", fs, dr > 0 ? "end" : "start", "#333");
      g += R.ln(xa + dr * (2.6 + tw("0", f)), top - 2.2 * R.k, xb - dr * (1.6 + tw("105", f)), top - 2.2 * R.k, 0.4, "", "#888");
      var ax = xb - dr * (1.6 + tw("105", f)); g += R.ln(ax, top - 2.2 * R.k, ax - dr * 1.2, top - 2.2 * R.k - 0.6, 0.4, "", "#888") + R.ln(ax, top - 2.2 * R.k, ax - dr * 1.2, top - 2.2 * R.k + 0.6, 0.4, "", "#888");
    });
    G.list.forEach(function(t){
      var zt = Z(t.top), zb = Z(t.bot);
      g += R.ln(x0 + marg - 1.5, zt, xs0 + nF * fw, zt, 0.3, "0.6 0.8", "#999");
      order.forEach(function(id){ var op = t.faces[id]; if (!op) return;
        var xa = UX(id, op.a), xb = UX(id, op.b), xl = Math.min(xa, xb), ww = Math.abs(xb - xa);
        g += R.rect(xl, zt, ww, zb - zt, CO.cutF, CO.cut, 1.2);
        var txt = fm(op.a) + "〜" + fm(op.b), wd = tw(txt, f), cxx = Math.max(xo[id] + wd / 2 + 0.8, Math.min(xo[id] + fw - wd / 2 - 0.8, xl + ww / 2));
        g += R.tx(cxx, zt - f * 0.75, txt, fs, "middle", CO.cut, true); });
      g += R.tx(x0, zt - f * 0.2, stepName(t), 8, "start", "#111", true);
      g += R.tx(x0, zt + f * 1.15, "上 " + fi(t.top + C.fin) + "　下 " + fi(t.bot + C.fin), 8, "start", "#111");
      g += R.tx(x0, zt + f * 2.4, "（床の仕上げから 上 " + fi(t.top) + "・下 " + fi(t.bot) + "）", 6.5, "start", "#555");
    });
    g += R.tx(x0, top - 9.2 * R.k, "高さ（合板から）", 8, "start", "#111", true);
    return g;
  }

  /* ---------- 回りの段板（1枚ぶん）：切る線・見える所の線・追い寸法・柱の所の拡大 ---------- */
  function treadGeo(G, t){
    if (!t.cut) return null;
    var a1 = t.a1, dO = [Math.cos(a1), Math.sin(a1)], nr = [Math.sin(a1), -Math.cos(a1)], f = G.f, O = null, best = -1e9;
    t.cut.forEach(function(p){ if (Math.abs(-Math.sin(a1) * p[0] + Math.cos(a1) * p[1] - f) < 1e-6){ var v = dO[0] * p[0] + dO[1] * p[1]; if (v > best){ best = v; O = p; } } });
    if (!O) return null;
    var uv0 = function(p){ return [dO[0] * (O[0] - p[0]) + dO[1] * (O[1] - p[1]), nr[0] * (p[0] - O[0]) + nr[1] * (p[1] - O[1])]; };
    var umin = 0; t.cut.forEach(function(p){ umin = Math.min(umin, uv0(p)[0]); });
    var uv = function(p){ var q = uv0(p); return [q[0] - umin, Math.max(0, q[1])]; };
    var h = G.h, pts = t.cut.map(function(p){ var q = uv(p); return { u: q[0], v: q[1], cl: Math.abs(p[0]) <= h + 0.01 && Math.abs(p[1]) <= h + 0.01 }; });
    var ks = (t.kesho || []).map(function(p){ var q = uv(p); q.cl = Math.abs(p[0]) <= h + 0.01 && Math.abs(p[1]) <= h + 0.01; return q; }), umax = 0, vmax = 0; pts.forEach(function(p){ umax = Math.max(umax, p.u); vmax = Math.max(vmax, p.v); });
    /* 段鼻の長さ（切る／見える所） */
    var onN = pts.filter(function(p){ return p.v < 1e-6; }).map(function(p){ return p.u; }), kN = ks.filter(function(p){ return p[1] < 1e-6; }).map(function(p){ return p[0]; });
    var span = function(a){ return a.length ? Math.max.apply(null, a) - Math.min.apply(null, a) : 0; };
    return { pts: pts, ks: ks, umax: umax, vmax: vmax, noseC: span(onN), noseK: span(kN), nose0: onN.length ? Math.min.apply(null, onN) : 0 };
  }
  function clipSeg(a, b, r){ var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - r[0], r[2] - a[0], a[1] - r[1], r[3] - a[1]];
    for (var i = 0; i < 4; i++){ if (Math.abs(P[i]) < 1e-12){ if (Q[i] < 0) return null; } else { var q = Q[i] / P[i]; if (P[i] < 0){ if (q > t1) return null; if (q > t0) t0 = q; } else { if (q < t0) return null; if (q < t1) t1 = q; } } }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]]; }
  function uniq(list, key){ var o = []; list.forEach(function(p){ if (!o.some(function(q){ return Math.abs(q - p[key]) < 0.3; })) o.push(p[key]); }); return o; }
  /* 角が寄り集まっている所（柱の所・外の角）＝別に大きく描く所 */
  function clusters(T){
    var P = T.pts, n = P.length, par = P.map(function(_, i){ return i; }), find = function(i){ while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, i, j;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if ((P[i].cl && P[j].cl) || Math.hypot(P[i].u - P[j].u, P[i].v - P[j].v) < 45) par[find(i)] = find(j);
    var gs = {}; P.forEach(function(p, k){ var r = find(k); (gs[r] = gs[r] || []).push(p); });
    var out = []; Object.keys(gs).forEach(function(k){ var g = gs[k], post = g.some(function(p){ return p.cl; }); if (g.length < 2 && !post) return;
      var us = g.map(function(p){ return p.u; }), vs = g.map(function(p){ return p.v; }), u0 = Math.min.apply(null, us), u1 = Math.max.apply(null, us), v0 = Math.min.apply(null, vs), v1 = Math.max.apply(null, vs);
      if (u1 - u0 > 170 || v1 - v0 > 170) return;
      var pad = 15, r = [u0 - pad, v0 - pad, u1 + pad, v1 + pad], ex;
      if (r[2] - r[0] < 56){ ex = (56 - (r[2] - r[0])) / 2; r[0] -= ex; r[2] += ex; } if (r[3] - r[1] < 56){ ex = (56 - (r[3] - r[1])) / 2; r[1] -= ex; r[3] += ex; }
      if (r[1] < -5){ r[3] += -5 - r[1]; r[1] = -5; } if (r[0] < -5){ r[2] += -5 - r[0]; r[0] = -5; }
      g.forEach(function(p){ p.grp = 1; }); out.push({ pts: g, r: r, post: post }); });
    out.sort(function(a, b){ return (b.post ? 1 : 0) - (a.post ? 1 : 0) || a.r[0] - b.r[0]; });
    return out.slice(0, 3);
  }
  function treadCell(R, G, t, C, x0, y0, w, hgt, opt){
    opt = opt || {};
    var T = treadGeo(G, t), g = "", m = G.m; if (!T) return R.tx(x0 + w / 2, y0 + hgt / 2, "この段板は描けません", 8);
    var f8 = R.fh(8), hd = opt.noHead ? 0 : 10.5 * R.k;
    if (!opt.noHead){
      g += R.tx(x0 + 1, y0 + 2.6 * R.k, stepName(t), 10, "start", "#111", true);
      g += R.tx(x0 + 1, y0 + 7.2 * R.k, treadInfo(T, t), 7, "start", "#333");
    }
    var CL = clusters(T), nC = CL.length, inR = function(p, r){ return p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3]; };
    var same = function(p){ return T.pts.some(function(c){ return Math.abs(c.u - p[0]) < 0.3 && Math.abs(c.v - p[1]) < 0.3; }); };
    var addI = function(arr, v, txt, from, col){ if (!arr.some(function(q){ return Math.abs(q.v - v) < 0.3; })) arr.push({ v: v, txt: txt, from: from, col: col, dash: from ? "0.6 0.6" : "" }); };
    /* 大きい絵 */
    var mw = opt.stack ? w : (nC ? w * 0.6 : w), mh = opt.stack ? (nC ? (hgt - hd) * 0.56 : hgt - hd) : hgt - hd;
    var mgS = 15 * R.k, mgB = 14.5 * R.k, ax0 = x0 + (m > 0 ? mgS : 3), ay1 = y0 + hd + mh - mgB, aw = mw - mgS - 4, ah = mh - mgB - 7 * R.k;
    var s = Math.min(aw / T.umax, ah / T.vmax, 0.26);
    ay1 -= (ah - T.vmax * s) / 2; ax0 += m * (aw - T.umax * s) / 2;
    var bx = m > 0 ? ax0 : ax0 + aw, X = function(u){ return bx + m * u * s; }, Y = function(v){ return ay1 - v * s; };
    var pl = new Placer(), poly = T.pts.map(function(p){ return [p.u, p.v]; });
    g += R.path("M" + poly.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "#FBF3E4", "#111", 1.3);
    var KS = opt.cutOnly ? [] : T.ks, FS = opt.fs || 8;   /* CAD-1204：画面では切る寸法だけ（見える所の青は出さない） */
    if (KS.length > 2) g += R.path("M" + KS.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "none", CO.apex, 0.6, "1.2 0.8");
    var itU = [{ v: 0, txt: "0" }], itV = [{ v: 0, txt: "0" }];
    T.pts.forEach(function(p){ if (p.grp) return; addI(itU, p.u, fm(p.u), [X(p.u), Y(p.v)]); addI(itV, p.v, fm(p.v), [X(p.u), Y(p.v)]); });
    var pu = T.pts.reduce(function(a, p){ return p.u > a.u ? p : a; }, T.pts[0]), pv = T.pts.reduce(function(a, p){ return p.v > a.v ? p : a; }, T.pts[0]);
    addI(itU, pu.u, fm(pu.u), [X(pu.u), Y(pu.v)]); addI(itV, pv.v, fm(pv.v), [X(pv.u), Y(pv.v)]);
    KS.forEach(function(p){ if (same(p) || CL.some(function(c){ return inR(p, c.r); })) return; addI(itU, p[0], fm(p[0]), [X(p[0]), Y(p[1])], CO.apex); addI(itV, p[1], fm(p[1]), [X(p[0]), Y(p[1])], CO.apex); });
    g += axisDims(R, pl, { P: function(u){ return [X(u), Y(0)]; }, sn: [0, 1], off: 3.2 * R.k, items: itU, fs: FS, rot: !opt.cutOnly });
    g += axisDims(R, pl, { P: function(v){ return [X(0), Y(v)]; }, sn: [-m, 0], off: 3.2 * R.k, items: itV, fs: FS });
    g += '<circle cx="' + X(0).toFixed(2) + '" cy="' + Y(0).toFixed(2) + '" r="0.8" fill="#111"/>';
    /* 寄り集まっている所を大きく（A＝柱の所、B・C＝外の角） */
    var edges = function(P, r, X2, Y2, col, sw, dash){ var o = ""; for (var i = 0; i < P.length; i++){ var c = clipSeg(P[i], P[(i + 1) % P.length], r); if (c && Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) > 1e-6) o += R.ln(X2(c[0][0]), Y2(c[0][1]), X2(c[1][0]), Y2(c[1][1]), sw, dash, col); } return o; };
    CL.forEach(function(c, ci){
      var r = c.r, nm = "ABC".charAt(ci), wx = Math.min(X(r[0]), X(r[2])), wy = Y(r[3]);
      g += R.rect(wx, wy, Math.abs(X(r[2]) - X(r[0])), (r[3] - r[1]) * s, "none", "#777", 0.5, "1 0.8");
      g += R.tx((X(r[0]) + X(r[2])) / 2, wy - f8 * 0.7, nm, 8, "middle", "#333", true);
      var ix0, iy0, iw, ih, ttlH = 5 * R.k;
      if (opt.stack){ iw = w / nC; ix0 = x0 + ci * iw; iy0 = y0 + hd + mh; ih = hgt - hd - mh; } else { iw = w - mw; ix0 = x0 + mw; ih = (hgt - hd) / nC; iy0 = y0 + hd + ci * ih; }
      var sgS = 15 * R.k, sgB = 14.5 * R.k, s2 = Math.min((iw - sgS - 4) / (r[2] - r[0]), (ih - ttlH - sgB - 2) / (r[3] - r[1]), 0.62);
      var ww = (r[2] - r[0]) * s2, hh = (r[3] - r[1]) * s2, jx = ix0 + (iw - sgS - ww) / 2 + (m > 0 ? 0 : sgS), jy = iy0 + ttlH + 1;
      var X2 = function(u){ return m > 0 ? jx + (u - r[0]) * s2 : jx + ww - (u - r[0]) * s2; }, Y2 = function(v){ return jy + hh - (v - r[1]) * s2; };
      g += R.tx(jx + ww / 2, iy0 + ttlH * 0.5, nm + (c.post ? "（柱の所）" : "（外の角）") + "を大きく", 7.5, "middle", "#333", true);
      try { var cp = PC.intersection([poly], [[[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]]); g += R.path(mpD(cp, X2, Y2), "#FBF3E4", "none", 0.1); } catch(e){}
      g += R.rect(jx, jy, ww, hh, "none", "#777", 0.5, "1 0.8");
      g += edges(poly, r, X2, Y2, "#111", 1.3, "");
      if (KS.length > 2) g += edges(KS, r, X2, Y2, CO.apex, 0.6, "1.2 0.8");
      var p2 = new Placer(), iU = [], iV = [];
      T.pts.forEach(function(p){ if (!inR([p.u, p.v], r)) return; addI(iU, p.u, fm(p.u), [X2(p.u), Y2(p.v)]); addI(iV, p.v, fm(p.v), [X2(p.u), Y2(p.v)]);
        g += '<circle cx="' + X2(p.u).toFixed(2) + '" cy="' + Y2(p.v).toFixed(2) + '" r="0.6" fill="#111"/>'; });
      KS.forEach(function(p){ if (same(p) || !inR(p, r)) return; addI(iU, p[0], fm(p[0]), [X2(p[0]), Y2(p[1])], CO.apex); addI(iV, p[1], fm(p[1]), [X2(p[0]), Y2(p[1])], CO.apex); });
      if (iU.length) g += axisDims(R, p2, { P: function(u){ return [X2(u), jy + hh]; }, sn: [0, 1], off: 2.2 * R.k, items: iU, fs: FS, rot: !opt.cutOnly });
      if (iV.length) g += axisDims(R, p2, { P: function(v){ return [m > 0 ? jx + ww : jx, Y2(v)]; }, sn: [m, 0], off: 2.2 * R.k, items: iV, fs: FS });
    });
    return g;
  }
  /* ---------- CAD-1205：ささら（壁側の化粧ささら）の刻み用（翔伍 12/18「ささらで刻み用もつくって」→ 下から上まで全部・板の端と下の端から・壁側だけ） ----------
     右廻りの形で計算（柱の芯が原点）。壁の面＝ささらの見える面（Wk）。壁ごとに、上りの向きに s を取る（L：y、F：x、R：−y）。
     踏板の溝＝その段の踏板が壁の面を横切る所 × 高さ（踏板の天端−厚み〜天端）。蹴込み板の溝＝蹴込み板の帯が壁の面を横切る所 × 高さ。
     板：下の板は入隅まで通し（壁の面＋ささらの厚み）、上の板は下の板の面に突き付ける。板の下の端＝いちばん低い溝の下から50（床より下にはしない） */
  function sasara(post, G, C){
    if (C.soto === "ate") return null;
    var Wk = G.Wk, st = C.st, big = G.sweep >= 180, T = C.T, ura = C.kk !== "omote", rise = post.riser;
    var r0 = C.conv === "kekomi" ? -C.t / 2 : C.p, r1 = r0 + C.t;   /* 蹴込み板の帯（上りの向きに、線から） */
    var nA = Math.min(post.nA || 0, post.j0), nB = post.nB || 0, tdA = post.tdA || TD0, tdB = post.tdB || TD0, nk = 0; post.kinds.forEach(function(k){ nk += k; });
    var top = function(k){ return Math.max(0, k) * rise; };
    var walls = [{ id: "L", nm: "下の直線側の壁", P0: [-Wk, 0], D: [0, 1], lo: -BIG, hi: Wk + st }];
    walls.push({ id: "F", nm: "正面の壁", P0: [0, Wk], D: [1, 0], lo: -Wk, hi: big ? Wk + st : BIG });
    if (big) walls.push({ id: "R", nm: "上の直線側の壁", P0: [Wk, 0], D: [0, -1], lo: -Wk, hi: BIG });
    var lineInt = function(W, hps){ var a = W.lo, b = W.hi;
      for (var i = 0; i < hps.length; i++){ var q = hps[i], k = q[0] * W.D[0] + q[1] * W.D[1], c = q[2] - (q[0] * W.P0[0] + q[1] * W.P0[1]);
        if (Math.abs(k) < 1e-12){ if (c < -1e-9) return null; continue; } var v = c / k; if (k > 0) b = Math.min(b, v); else a = Math.max(a, v); }
      return b - a > 0.5 ? [a, b] : null; };
    /* 上りの向き n・線の位置 o0・道の側（lane）で、帯 o0+lo 〜 o0+hi の半平面 */
    var band = function(n, o0, lo, hi, lane){ var hp = [[-n[0], -n[1], -(o0 + lo)], [n[0], n[1], o0 + hi]]; return lane ? hp.concat([lane]) : hp; };
    var items = [];   /* {kind:"t"|"r", step, hps, z0, z1} */
    var laneA = [1, 0, 0], laneB = big ? [-1, 0, 0] : [0, -1, 0], nIn = [0, 1], nOut = big ? [0, -1] : [1, 0];
    var riserZ = function(k){ var z1 = top(k + 1) - T; if (k + 1 >= post.n) z1 = top(post.n); return ura ? [top(k), z1] : [Math.max(0, top(k) - T), z1]; };
    var fB = G.f, bB = G.b;
    /* 下の直線：段 j0−i+1（i=1..nA）。前の蹴込み芯＝ o = −tdA×i、後ろ＝ −tdA×(i−1) */
    for (var i = 1; i <= nA; i++){ var stp = post.j0 - i + 1;
      items.push({ kind: "t", step: stp, hps: band(nIn, 0, -tdA * i - fB, -tdA * (i - 1) + bB, laneA), z0: top(stp) - T, z1: top(stp) });
      var ky = post.j0 - i; items.push({ kind: "r", step: ky, hps: band(nIn, -tdA * i, r0, r1, laneA), z0: riserZ(ky)[0], z1: riserZ(ky)[1] }); }
    /* 回り：踏板は build の形、蹴込み板は柱の芯から出る線（光の向き a・上りの向き n=(sin a, −cos a)） */
    G.list.forEach(function(t){ if (t.straight) return; items.push({ kind: "t", step: t.step, hps: t.hps, z0: t.top - T, z1: t.top }); });
    G.A.forEach(function(deg, k){ var a = rad(deg), n = [Math.sin(a), -Math.cos(a)], ray = [-Math.cos(a), -Math.sin(a), 0], ky = post.j0 + k;
      if (k === 0 && nA === 0 && post.j0 > 0) { /* 前が別の形の時も同じ */ }
      items.push({ kind: "r", step: ky, hps: band(n, 0, r0, r1, ray), z0: riserZ(ky)[0], z1: riserZ(ky)[1] }); });
    /* 上の直線：段 j0+nk+i（i=1..nB）。前の蹴込み芯＝ tdB×(i−1)、後ろ＝ tdB×i */
    for (var j = 1; j <= nB; j++){ var sp = post.j0 + nk + j;
      items.push({ kind: "t", step: sp, hps: band(nOut, 0, tdB * (j - 1) - fB, tdB * j + bB, laneB), z0: top(sp) - T, z1: top(sp) });
      items.push({ kind: "r", step: sp, hps: band(nOut, tdB * j, r0, r1, laneB), z0: riserZ(sp)[0], z1: riserZ(sp)[1] }); }
    var out = [];
    walls.forEach(function(W){
      var gr = [];
      items.forEach(function(it){ if (it.z1 - it.z0 < 0.5) return; var iv = lineInt(W, it.hps); if (iv) gr.push({ kind: it.kind, step: it.step, s0: iv[0], s1: iv[1], z0: it.z0, z1: it.z1 }); });
      if (!gr.length) return;
      var smin = Math.min.apply(null, gr.map(function(q){ return q.s0; })), smax = Math.max.apply(null, gr.map(function(q){ return q.s1; }));
      var zmin = Math.min.apply(null, gr.map(function(q){ return q.z0; })), zmax = Math.max.apply(null, gr.map(function(q){ return q.z1; }));
      var a = W.lo > -BIG + 1 ? W.lo : smin - 50, b = W.hi < BIG - 1 ? W.hi : smax + 50, zb = Math.max(0, zmin - 50), zt = zmax + 50;
      gr.forEach(function(q){ q.s0 = Math.max(q.s0, a); q.s1 = Math.min(q.s1, b); });
      gr.sort(function(p, q){ return p.s0 - q.s0 || p.z0 - q.z0; });
      var shr = (W.id === "L" && post.shareA && nA > 0) || (W.id === (big ? "R" : "F") && post.shareB && nB > 0);
      out.push({ id: W.id, nm: W.nm, a: a, b: b, zb: zb, zt: zt, len: b - a, wid: zt - zb, gr: gr, share: shr });
    });
    return out;
  }
  function sasaraCell(R, G, C, w, sel){
    var g = "", m = G.m, f = R.fh(9), mg = 10 * R.k, Wd = sel;
    var s = Math.min((w - 2 * mg) / Wd.len, 150 / Wd.wid), hgt = Wd.wid * s + f * 3.8;
    var ox = (w - Wd.len * s) / 2, oy = f * 1.0 + Wd.wid * s;
    var X = function(sv){ return m > 0 ? ox + (sv - Wd.a) * s : ox + (Wd.b - sv) * s; }, Y = function(z){ return oy - (z - Wd.zb) * s; };
    g += R.rect(ox, Y(Wd.zt), Wd.len * s, Wd.wid * s, "#F6E9D2", "#6B4A1F", 1.0);
    Wd.gr.forEach(function(q){ g += R.rect(Math.min(X(q.s0), X(q.s1)), Y(q.z1), Math.abs(X(q.s1) - X(q.s0)), (q.z1 - q.z0) * s, q.kind === "t" ? "#E8742C" : "#F3B987", "#9A4A12", 0.5); });
    var pl = new Placer();
    pl.add([ox - f, Y(Wd.zb) + f * 0.6, ox + Wd.len * s + f, Y(Wd.zb) + f * 2.2]);
    Wd.gr.forEach(function(q){ if (q.kind !== "t") return; var cx = (X(q.s0) + X(q.s1)) / 2, cy = Y(q.z1) - f * 0.9 < Y(Wd.zt) + f * 0.6 ? Y(q.z0) + f * 0.9 : Y(q.z1) - f * 0.9, bb = pl.box(cx, cy, String(q.step), f, "middle"); if (pl.free(bb)){ pl.add(bb); g += R.tx(cx, cy, String(q.step), 9, "middle", "#9A4A12", true); } });
    var x0 = m > 0 ? ox : ox + Wd.len * s;
    g += '<circle cx="' + ox.toFixed(2) + '" cy="' + Y(Wd.zb).toFixed(2) + '" r="0.9" fill="#111"/>';
    g += R.tx(ox, Y(Wd.zb) + f * 1.4, "0", 9, "middle", "#111", true);
    g += R.tx(ox + Wd.len * s, Y(Wd.zb) + f * 1.4, "長さ " + fi(Wd.len) + " × 幅 " + fi(Wd.wid), 9, "end", "#111", true);
    return { g: g, h: hgt };
  }
  /* CAD-1204：切る形の各辺の長さと角度（翔伍 12/18「一番カット寸法が知りたいのに見にくい」→「辺の長さの図＋追い寸法の図」の両方） */
  function edgeCell(R, G, t, C, x0, y0, w, hgt){
    var T = treadGeo(G, t), g = "", m = G.m; if (!T) return R.tx(x0 + w / 2, y0 + hgt / 2, "この段板は描けません", 8);
    var P = T.pts.map(function(p){ return [p.u, p.v]; }), n = P.length, FS = 10, f = R.fh(FS), mg = 13 * R.k;
    var s = Math.min((w - 2 * mg) / T.umax, (hgt - 2 * mg) / T.vmax, 0.3); hgt = Math.min(hgt, T.vmax * s + 2 * mg); var ox = x0 + (w - T.umax * s) / 2, oy = y0 + (hgt + T.vmax * s) / 2;
    var X = function(u){ return m > 0 ? ox + u * s : ox + (T.umax - u) * s; }, Y = function(v){ return oy - v * s; };
    var inside = function(u, v){ var c = false; for (var i = 0, j = n - 1; i < n; j = i++){ var a = P[i], b = P[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    g += R.path("M" + P.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "#FBF3E4", "#111", 1.6);
    var pl = new Placer(), out = "";
    /* 板の外の枠（ここが 0 の角）と、取る板の大きさは上に書く */
    P.forEach(function(p){ pl.add([X(p[0]) - 0.6, Y(p[1]) - 0.6, X(p[0]) + 0.6, Y(p[1]) + 0.6]); });
    for (var i = 0; i < n; i++){
      var a = P[i], b = P[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) continue;
      var mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2, nu = -(b[1] - a[1]) / len, nv = (b[0] - a[0]) / len;
      if (inside(mu + nu * 2, mv + nv * 2)){ nu = -nu; nv = -nv; }
      var nose = a[1] < 1e-6 && b[1] < 1e-6, txt = (nose ? "段鼻 " : "") + fm(len), short = len * s < tw(txt, f) + 2;
      var sx = X(mu), sy = Y(mv), dx = (X(mu + nu) - X(mu)), dy = (Y(mv + nv) - Y(mv)), dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      var tw0 = tw(txt, f), placed = null;
      for (var k = 0; k < 40 && !placed; k++){
        var dist = 1.2 + k * 1.1, cx = sx + dx * (dist + Math.abs(dx) * tw0 / 2 + Math.abs(dy) * f * 0.55), cy = sy + dy * (dist + Math.abs(dy) * f * 0.55 + Math.abs(dx) * f * 0.2);
        var bb = pl.box(cx, cy, txt, f, "middle"); if (pl.free(bb)){ pl.add(bb); placed = [cx, cy, dist]; }
      }
      if (!placed) continue;
      if (placed[2] > 4 || short) out += R.ln(sx, sy, placed[0] - dx * tw0 / 2 * Math.abs(dx), placed[1] - dy * f * 0.5, 0.4, "", "#777");
      out += R.tx(placed[0], placed[1], txt, FS, "middle", "#111", true);
    }
    /* 角度（直角でない角）。短い辺（欠き・角の小さい面取り）は飛ばして、長い辺どうしの角で出す（2段廻りの 45° など） */
    var inv = function(sx, sy){ return [m > 0 ? (sx - ox) / s : T.umax - (sx - ox) / s, (oy - sy) / s]; };
    var inBox = function(bb){ var c = [[bb[0] - 0.8, bb[1] - 0.8], [bb[2] + 0.8, bb[1] - 0.8], [bb[2] + 0.8, bb[3] + 0.8], [bb[0] - 0.8, bb[3] + 0.8]]; return c.every(function(q){ var r = inv(q[0], q[1]); return inside(r[0], r[1]); }); };   /* 字が板の線に掛からない */
    var E = []; for (var q = 0; q < n; q++){ var qa = P[q], qb = P[(q + 1) % n], ql = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); if (ql >= 30) E.push({ a: qa, d: [(qb[0] - qa[0]) / ql, (qb[1] - qa[1]) / ql] }); }
    for (var j = 0; j < E.length && E.length > 2; j++){
      var e1 = E[j], e2 = E[(j + 1) % E.length], cr = e1.d[0] * e2.d[1] - e1.d[1] * e2.d[0]; if (Math.abs(cr) < 1e-6) continue;
      var tt = ((e2.a[0] - e1.a[0]) * e2.d[1] - (e2.a[1] - e1.a[1]) * e2.d[0]) / cr, I = [e1.a[0] + e1.d[0] * tt, e1.a[1] + e1.d[1] * tt];
      var v1 = [-e1.d[0], -e1.d[1]], v2 = e2.d, ang = Math.acos(Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1]))) * 180 / Math.PI;
      if (Math.abs(ang - 90) < 0.6 || ang > 179) continue;
      var bu = v1[0] + v2[0], bv = v1[1] + v2[1], bl = Math.hypot(bu, bv); if (bl < 1e-6) continue; bu /= bl; bv /= bl;
      if (!inside(I[0] + bu * 25, I[1] + bv * 25)) continue;
      var at = fm(ang) + "°", vx = X(I[0]), vy = Y(I[1]), sbx = X(I[0] + bu) - vx, sby = Y(I[1] + bv) - vy, sbl = Math.hypot(sbx, sby) || 1, rr = 4.2;
      sbx /= sbl; sby /= sbl;
      var s1 = [X(I[0] + v1[0]) - vx, Y(I[1] + v1[1]) - vy], s2 = [X(I[0] + v2[0]) - vx, Y(I[1] + v2[1]) - vy], n1 = Math.hypot(s1[0], s1[1]), n2 = Math.hypot(s2[0], s2[1]);
      var A1 = [vx + s1[0] / n1 * rr, vy + s1[1] / n1 * rr], A2 = [vx + s2[0] / n2 * rr, vy + s2[1] / n2 * rr], swp = (s1[0] * s2[1] - s1[1] * s2[0]) > 0 ? 1 : 0;
      for (var kk = 0; kk < 14; kk++){ var dq = rr + 2.2 + tw(at, R.fh(9)) * 0.45 + kk * 1.2, cx2 = vx + sbx * dq, cy2 = vy + sby * dq, bb2 = pl.box(cx2, cy2, at, R.fh(9), "middle");
        if (pl.free(bb2) && inBox(bb2)){ pl.add(bb2); out += '<path d="M' + A1[0].toFixed(2) + "," + A1[1].toFixed(2) + " A" + rr + "," + rr + " 0 0 " + swp + " " + A2[0].toFixed(2) + "," + A2[1].toFixed(2) + '" fill="none" stroke="#B3261E" stroke-width="0.3"/>' + R.tx(cx2, cy2, at, 9, "middle", "#B3261E", true); break; } }   /* 字が入らない角は弧も出さない */
    }
    g += out;
    return { g: g, h: hgt };
  }
  function treadInfo(T, t){ return "板 " + fm(Math.ceil(T.umax)) + "×" + fm(Math.ceil(T.vmax)) + "　段鼻 切る" + fm(T.noseC) + "（見える所" + fm(T.noseK) + "）　後ろの辺は段鼻から" + fm(t.D) + "°"; }

  /* ---------- 図面集の紙 ---------- */
  function kkTxt(C){ return C.kk === "omote" ? "蹴込み板は段板の後ろに付く（段板は蹴込み板の表まで）" : "蹴込み板は段板の上に乗る（段板は蹴込み板の裏まで）"; }
  function sotoTxt(C){ return C.soto === "jika" ? "ささら" + fm(C.st) + "を柱に直貼り・差し込み" + fm(C.sd) : C.soto === "ate" ? "ささら無し（ボードに当てる）" : "ささら" + fm(C.st) + "をボードの上に貼る・差し込み" + fm(C.sd); }
  function postTxt(p){ var n = 0; p.kinds.forEach(function(k){ n += k; }); return (p.dir === "R" ? "右廻り" : "左廻り") + "・" + p.kinds.map(function(k){ return k === 1 ? "踊り場" : k + "段"; }).join("＋") + "（" + (90 * p.kinds.length) + "°）・下から" + (p.j0 + 1) + "〜" + (p.j0 + n) + "段目"; }
  function grid(n){ var cols = n <= 3 ? n : n <= 6 ? 3 : 4; return { cols: cols, rows: Math.ceil(n / cols) }; }
  function sheet(kind){
    if (/^kd1199:\d+:(pc|db)$/.test(String(kind))) return pcSheet(+String(kind).split(":")[1], String(kind).split(":")[2]);   /* CAD-1202 */
    var q = String(kind).split(":"), P = posts(), post = P[+q[1]], ty = q[2], W = 386, H = 228, g = "", R = mkR(true, 1);
    if (!post) return { g: R.tx(190, 110, "回り階段がありません", 8), W: W, H: 228, info: { title: "階段の加工図", fit: true } };
    var C = conf(), G = build(post, C), L = G.list;
    var head = function(t1, t2){ return R.tx(2, 4, t1, 12, "start", "#111", true) + R.tx(2, 10.5, t2, 7.5, "start", "#333"); };
    if (ty === "p"){
      g += head("階段の柱の欠き（上から見た図）　" + postTxt(post), "色の所を欠く。数字は柱の角（●＝0）から追った寸法。茶＝欠きの口の端、青＝斜めの墨の奥の端（頂点 ×）。深さ " + fm(C.d) + "。薄い青＝差し込む段板。");
      var gr = grid(L.length), cw = W / gr.cols, ch = (H - 15) / gr.rows, s = Math.min(0.62, (cw - 58) / 105, (ch - 50) / 105);
      L.forEach(function(t, i){ var cx0 = (i % gr.cols) * cw, cy0 = 15 + Math.floor(i / gr.cols) * ch;
        if (i % gr.cols) g += R.ln(cx0, cy0 + 2, cx0, cy0 + ch - 2, 0.3, "0.6 0.8", "#aaa");
        if (i >= gr.cols && i % gr.cols === 0) g += R.ln(2, cy0, W - 2, cy0, 0.3, "0.6 0.8", "#aaa");
        g += R.tx(cx0 + cw / 2, cy0 + 4.2, stepName(t), 9, "middle", "#111", true);
        g += R.tx(cx0 + cw / 2, cy0 + 9, "高さ（合板から）上 " + fi(t.top + C.fin) + "・下 " + fi(t.bot + C.fin), 7, "middle", "#333");
        g += planCell(R, G, t, C, cx0 + cw / 2, cy0 + 11 + (ch - 11) / 2 - (G.sweep >= 180 ? 1.5 : 0), s); });
    } else if (ty === "e"){
      g += head("階段の柱の欠き（展開図・高さ）　" + postTxt(post), "柱を外から見て、面を開いて並べた図。色の所が欠きの口。数字は各面の 0 の角から追った寸法（横は拡大・縦は縮めて描いている）。");
      var kw = 118, ks = G.sweep >= 180 ? 0.05 : 0.062;
      g += R.tx(2, 19, "全体図（芯々910）", 8, "start", "#111", true);
      g += keyPlan(R, G, C, G.sweep >= 180 ? 62 : (G.m > 0 ? 84 : 40), 96, ks, null);
      g += R.tx(2, 122, "実線＝段鼻　点線＝蹴込み板　一点鎖線＝" + (C.conv === "kekomi" ? "蹴込芯" : "段鼻芯"), 7, "start", "#333");
      g += R.tx(2, 128, "数字＝回りの何段目か（下＝回りの手前の直線、上＝回りの先の直線）", 7, "start", "#333");
      g += elev(R, post, G, C, kw + 8, 16, W - kw - 10, H - 18);
    } else {
      var Wl = L.filter(function(t){ return !t.straight; });
      g += head("回りの段板　" + postTxt(post) + "　" + sotoTxt(C), "太い線＝切る線。青い点線・青い数字＝見える所（化粧）の線。数字は板の角（●＝0）から追った寸法（下の縦書きの数字＝段鼻に沿って／横の数字＝段鼻から直角に）。段鼻を下にして、上から見た形。");
      var g2 = Wl.length <= 2 ? { cols: Wl.length, rows: 1 } : Wl.length <= 4 ? { cols: 2, rows: 2 } : { cols: 3, rows: Math.ceil(Wl.length / 3) }, cw2 = W / g2.cols, ch2 = (H - 15) / g2.rows;
      Wl.forEach(function(t, i){ var cx0 = (i % g2.cols) * cw2, cy0 = 15 + Math.floor(i / g2.cols) * ch2;
        if (i % g2.cols) g += R.ln(cx0, cy0 + 2, cx0, cy0 + ch2 - 2, 0.3, "0.6 0.8", "#aaa");
        if (i >= g2.cols && i % g2.cols === 0) g += R.ln(2, cy0, W - 2, cy0, 0.3, "0.6 0.8", "#aaa");
        g += treadCell(R, G, t, C, cx0 + 2, cy0 + 2, cw2 - 4, ch2 - 4); });
    }
    /* <g> で包む：図面集の仕上げ（字の後ろに白い四角を敷く）は直下の字だけに掛かる。ここは字を重ねない様に置いてあるので、白い四角は要らない */
    return { g: '<g class="kd1199">' + g + '</g>', W: W, H: H, info: { title: "階段の加工図", fit: true } };
  }
  function list(){
    var P = posts(), out = [], no = 3, C = conf(), pad = function(n){ return (n < 10 ? "0" : "") + n; };
    P.forEach(function(p, i){
      var n = 0; p.kinds.forEach(function(k){ n += k; });
      var sfx = P.length > 1 ? "①②③④⑤⑥⑦⑧⑨".charAt(i) : "";
      var base = ["柱105角。" + (C.conv === "kekomi" ? "蹴込芯（放射の線＝蹴込み板の芯）" : "段鼻芯（放射の線＝段鼻）") + "。蹴上げ " + fi(p.riser) + "・踏板 " + fm(C.T) + "・段鼻の出 " + fm(C.p) + "・蹴込み板 " + fm(C.t) + "。",
        kkTxt(C) + "。寸法はピッタリ（逃げなし）。逃げは作る人が見る。"];
      out.push({ no: "K-" + pad(no++), name: "階段の柱の欠き（平面）" + sfx, kind: "kd1199:" + i + ":p", notes: base.concat(["斜めの墨は、口の端と頂点（×）を結ぶ。頂点は、面から深さ" + fm(C.d) + "の線の上。（深○）と付く頂点は、その深さの所。", "高さは次の展開図。数字・納めは、図の下の［階段の納めを選ぶ］で変えられる。"]) });
      out.push({ no: "K-" + pad(no++), name: "階段の柱の欠き（展開）" + sfx, kind: "kd1199:" + i + ":e", notes: base.concat(["高さは1階の合板の上から（床の仕上げ " + fm(C.fin) + " を足してある）。土台の天端からは、合板の厚みを足す。", "欠きの高さ＝踏板の厚み。奥の形（斜め・頂点）は、上から見た図。"]) });
      out.push({ no: "K-" + pad(no++), name: "回りの段板" + sfx, kind: "kd1199:" + i + ":t", notes: ["外側：" + sotoTxt(C) + "。柱側：柱に " + fm(C.d) + " 差し込む。ボード12.5・柱105角で計算。", "切る線＝差し込む分まで入れた寸法。見える所（化粧）＝ささらの面・柱の面まで。取り違えない様に。", kkTxt(C) + "。寸法はピッタリ（逃げなし）。", "直線の段板は、内々（見える所）に両側の差し込みを足す。"] });
    });
    /* CAD-1202：階段プレカット図・段板の図（回りの無い階段にも出す） */
    var SS = stairs();
    SS.forEach(function(o, si){
      var sfx = SS.length > 1 ? "①②③④⑤⑥⑦⑧⑨".charAt(si) : "";
      out.push({ no: "K-" + pad(no++), name: "階段プレカット図" + sfx, kind: "kd1199:" + si + ":pc", notes: ["ウッドワン（ジャストカット階段）の図の形。数字は図の下の［階段の納めを選ぶ］の値（踏板厚・鼻の出・蹴込み板・ささら）。蹴上げ・段数・形は図面の階段から。", "側板の上の線は段鼻から直角に" + PCK.hk + "、幅は直" + PCK.bwS + "・廻り" + PCK.bwM + "（目安）。側板の長さは段鼻の線に沿った長さ（目安）。直の踏板・蹴込み板は、両側が側板の時の長さ。"] });
      out.push({ no: "K-" + pad(no++), name: "段板の図" + sfx, kind: "kd1199:" + si + ":db", notes: ["直の踏板の奥行＝踏面＋鼻の出（蹴込み板が段板の上に乗る時は＋蹴込み板の厚み）。回りの段板は「回りの段板」の紙と同じ計算（柱に差し込む分まで）。", "寸法はピッタリ（逃げなし）。逃げは作る人が見る。"] });
    });
    return out;
  }

  /* ---------- CAD-1202：階段プレカット図（ウッドワンの形）・段板の図 ---------- */
  /* 翔伍 12/18「これが俺がよく見る階段図面だからプレカット図これに寄せて。プラス段板の図と、寸法まで書いてくれたらオッケー」
     （ウッドワン ジャストカット階段の図：側板の立面図・平面・条件の表）。K-03〜（柱の欠き・回りの段板）はそのまま。
     ・図面の階段の並び（直・廻り・踊り場）から、段ごとの線（蹴込芯／段鼻芯）を柱の芯（910）の上に作る。いちばん長い直が左へ上がる向きに描く。
     ・段板の形＝段鼻から後ろの辺まで（鼻の出・蹴込み板の納めを入れる）。壁の側は、ささら（側板）の面まで。数字は［階段の納めを選ぶ］と同じ。
     ・側板の立面図＝外回りの側板を、向きのそろう面ごとに1枚（階段の中から壁を見た向き）。内側（親柱の間）の側板は平面に記号だけ。
     ・側板の上の線＝段鼻を結んだ線から直角に40（ウッドワンの「巾木寸法」54.52＝40÷cos）。幅は 直240・廻り300（ウッドワンの品）。目安。 */
  var PCK = { hk: 40, bwS: 240, bwM: 300, kama: 110, ext: 120 };
  function vA(a, b){ return [a[0] + b[0], a[1] + b[1]]; }
  function vS(a, k){ return [a[0] * k, a[1] * k]; }
  function vD(a, b){ return a[0] * b[0] + a[1] * b[1]; }
  function vR(v, an){ var c = Math.cos(an), s = Math.sin(an); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }
  function vN(v){ var l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function onLn(P, ln){ var w = [P[0] - ln.p[0], P[1] - ln.p[1]]; return Math.abs(w[0] * ln.d[1] - w[1] * ln.d[0]) < 0.05; }
  function foOf(C){ return HP + (C.soto === "jika" ? C.st : C.soto === "ate" ? BD : BD + C.st); }   /* 柱の芯から、段板が当たる面（ささらの面）まで */
  function inPoly(P, q){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if (((P[i][1] > q[1]) !== (P[j][1] > q[1])) && (q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; }
  /* 線 p0＋t・dir が多角形の中にある t の区間 */
  function lineIn(poly, p0, dir){
    var ts = [], n = poly.length, out = [];
    for (var i = 0; i < n; i++){ var a = poly[i], b = poly[(i + 1) % n], e = [b[0] - a[0], b[1] - a[1]], den = dir[0] * e[1] - dir[1] * e[0]; if (Math.abs(den) < 1e-12) continue;
      var w = [a[0] - p0[0], a[1] - p0[1]], t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * dir[1] - w[1] * dir[0]) / den; if (u >= -1e-9 && u <= 1 + 1e-9) ts.push(t); }
    ts.sort(function(x, y){ return x - y; });
    for (var k = 0; k + 1 < ts.length; k++){ if (ts[k + 1] - ts[k] < 0.01) continue; var m = (ts[k] + ts[k + 1]) / 2;
      if (inPoly(poly, [p0[0] + dir[0] * m, p0[1] + dir[1] * m])){ var l = out[out.length - 1]; if (l && ts[k] - l[1] < 0.02) l[1] = ts[k + 1]; else out.push([ts[k], ts[k + 1]]); } }
    return out;
  }
  function cen(P){ var a = 0, x = 0, y = 0; for (var i = 0; i < P.length; i++){ var p = P[i], q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; } return Math.abs(a) < 1e-9 ? P[0] : [x / (3 * a), y / (3 * a)]; }

  /* 図面の階段（stairs() の si 番目）→ 段・壁・柱の形（平面の座標・y は下向き） */
  function pcWalk(parts, h0, C){
    var t0 = null; parts.forEach(function(q){ if (!t0 && q.t === "m") t0 = q.dir === "R" ? "R" : "L"; });
    var outS = t0 === "R" ? "L" : "R", h = h0, A = [0, 0], els = [], L = [], W = [], posts = [];
    parts.forEach(function(q){
      var r = [-h[1], h[0]], ei = els.length, e;
      if (q.t === "s"){
        var td = q.td > 0 ? q.td : 227.5, nn = q.n || 0, len = td * nn; if (nn < 1) return;
        var a1 = vA(A, vS(r, MW));
        e = { t: "s", n: nn, td: td, A: A, h: h, r: r, len: len, box: [A, a1, vA(a1, vS(h, len)), vA(A, vS(h, len))] };
        for (var k = 0; k < nn; k++) L.push({ p: vA(A, vS(h, td * k)), d: r, up: h, ei: ei, ln: MW, s: 1 });
        W.push({ ei: ei, a: a1, b: vA(a1, vS(h, len)), nrm: r, out: outS === "R", t: "s" }, { ei: ei, a: A, b: vA(A, vS(h, len)), nrm: vS(r, -1), out: outS === "L", t: "s" });
        A = vA(A, vS(h, len));
      } else {
        var kind = q.kind === 1 || q.kind === 2 ? q.kind : 3, isR = q.dir === "R", sg = isR ? 1 : -1;
        var c1 = vA(A, vS(r, MW)), c2 = vA(c1, vS(h, MW)), c3 = vA(A, vS(h, MW)), P = isR ? c1 : A, d0 = isR ? vS(r, -1) : r;
        e = { t: "m", kind: kind, dir: isR ? "R" : "L", P: P, A: A, h: h, r: r, box: [A, c1, c2, c3] };
        for (var i = 0; i < kind; i++){ var an = i * Math.PI / 2 / kind, dd = vR(d0, sg * an); L.push({ p: P, d: dd, up: vR(dd, sg * Math.PI / 2), ei: ei, piv: P, ln: MW / Math.max(Math.abs(Math.cos(an)), Math.abs(Math.sin(an))), m: i }); }
        if (isR) W.push({ ei: ei, a: A, b: c3, nrm: vS(r, -1), out: true, t: "m" }, { ei: ei, a: c3, b: c2, nrm: h, out: true, t: "m" });
        else W.push({ ei: ei, a: c1, b: c2, nrm: r, out: true, t: "m" }, { ei: ei, a: c2, b: c3, nrm: h, out: true, t: "m" });
        posts.push(P);
        if (isR){ A = c2; h = r; } else h = vS(r, -1);
      }
      els.push(e);
    });
    var rr = [-h[1], h[0]];
    L.push({ p: A, d: rr, up: h, ei: els.length - 1, ln: MW, top: true, s: 1 });
    return { els: els, L: L, W: W, posts: posts, A: A, h: h, rr: rr };
  }
  function pcModel(si){
    var s = st(), A306 = window.__st306, o = stairs()[si]; if (!o || !A306 || !s) return null;
    var C = conf(), H = +o.kh || kdH1208(s), c = null, parts;
    try { if (typeof stairCount750 === "function") c = stairCount750(o, H); } catch(e){}
    parts = (c && Array.isArray(c.parts) && c.parts.length) ? c.parts : A306.partsOf(o);
    var tot = 0; parts.forEach(function(q){ tot += q.t === "m" ? (q.kind || 0) : (q.n || 0); });
    if (tot < 1) return null;
    var n = (c && c.n > 0 && c.n === tot + 1) ? c.n : tot + 1, riser = H / n;
    /* いちばん長い直が、左（西）へ上がる向きに回して描く（ウッドワンの図と同じ向き） */
    var w0 = pcWalk(parts, [0, -1], C), best = null; w0.els.forEach(function(e){ if (e.t === "s" && (!best || e.len > best.len + 0.1)) best = e; });
    var h0 = [0, -1]; if (best){ var ang = Math.PI - Math.atan2(best.h[1], best.h[0]); h0 = vR([0, -1], ang); h0 = [Math.round(h0[0] * 1e9) / 1e9, Math.round(h0[1] * 1e9) / 1e9]; }
    var Wk = pcWalk(parts, h0, C), els = Wk.els, L = Wk.L, W = Wk.W;
    if (!els.length || L.length !== tot + 1) return null;
    var fo = foOf(C), dl = C.conv === "kekomi" ? C.p + C.t / 2 : 0, bk = C.p + (C.kk !== "omote" ? C.t : 0);
    /* 段板が乗る所（壁の側はささらの面まで）。始まりと終わりは少し延ばす（段鼻の出・上の蹴込み板） */
    var clr = [];
    els.forEach(function(e, ei){
      var lo = 0, hi = MW, a0 = ei === 0 ? -PCK.ext : 0, a1 = e.t === "s" ? e.len : MW;
      W.forEach(function(w){ if (w.ei !== ei) return; var cr = vD(w.nrm, e.r), ch = vD(w.nrm, e.h);
        if (cr > 0.999) hi = MW - fo; else if (cr < -0.999) lo = fo; else if (ch > 0.999) a1 = MW - fo; });
      if (ei === els.length - 1){ if (e.t === "s") a1 = e.len + PCK.ext; else if (e.dir === "L") lo = -PCK.ext; else hi = MW + PCK.ext; }
      var pt = function(x, y){ return vA(vA(e.A, vS(e.r, x)), vS(e.h, y)); };
      clr.push([[pt(lo, a0), pt(hi, a0), pt(hi, a1), pt(lo, a1), pt(lo, a0)]]);
    });
    var CLR = null; try { CLR = biggest(PC.union.apply(null, clr)); } catch(e){ CLR = null; }
    if (!CLR) return null;
    var big = 40000, T = [];
    for (var j = 0; j < tot; j++){
      var l1 = L[j], l2 = L[j + 1], pn = vA(l1.p, vS(l1.up, -dl)), pb = vA(vA(l2.p, vS(l2.up, -dl)), vS(l2.up, bk));
      var poly = [[-big, -big], [big, -big], [big, big], [-big, big]];
      poly = clipHP(poly, -l1.up[0], -l1.up[1], -vD(l1.up, pn));
      poly = clipHP(poly, l2.up[0], l2.up[1], vD(l2.up, pb));
      var piv = l1.piv || l2.piv;
      if (piv && onLn(piv, l1) && onLn(piv, l2)){
        var od = function(ln){ var e1 = ln.p, e2 = vA(ln.p, vS(ln.d, ln.ln)); return vN(Math.hypot(e1[0] - piv[0], e1[1] - piv[1]) > Math.hypot(e2[0] - piv[0], e2[1] - piv[1]) ? vA(e1, vS(piv, -1)) : vA(e2, vS(piv, -1))); };
        var bi = vA(od(l1), od(l2)); poly = clipHP(poly, -bi[0], -bi[1], -vD(bi, piv));
      }
      var tp = null; try { tp = poly.length > 2 ? biggest(PC.intersection([poly.concat([poly[0]])], [CLR.concat([CLR[0]])])) : null; } catch(e){ tp = null; }
      T.push({ j: j + 1, top: (j + 1) * riser, poly: tp, l1: l1, l2: l2, pn: pn, ei: l1.ei, w: els[l1.ei].t === "m" && !(l1.m === 0 && els[l1.ei].kind === 1) });
    }
    var lt = L[tot], kpn = vA(lt.p, vS(lt.up, -dl));
    var kama = [kpn, vA(kpn, vS(lt.d, MW)), vA(vA(kpn, vS(lt.d, MW)), vS(lt.up, PCK.kama)), vA(kpn, vS(lt.up, PCK.kama))];
    /* 側板の名前：外回り（廻りの外の壁）を下から A・B・C…、内側（親柱の間）はその続き */
    var chain = W.filter(function(w){ return w.out; }), inner = W.filter(function(w){ return !w.out; }), LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    chain.concat(inner).forEach(function(w, i){ w.nm = LET.charAt(i) || "?"; w.bw = w.t === "m" ? PCK.bwM : PCK.bwS; });
    var G = []; chain.forEach(function(w){ var g = G[G.length - 1]; if (g && vD(g.nrm, w.nrm) > 0.999) g.w.push(w); else G.push({ nrm: w.nrm, w: [w] }); });
    /* 外回りの側板を1本に開く（角は面どうしで合わせる）：S＝開いた長さ */
    var cum = 0; chain.forEach(function(w, i){ w.L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); w.dir = vN([w.b[0] - w.a[0], w.b[1] - w.a[1]]);
      w.t0 = i > 0 && vD(chain[i - 1].nrm, w.nrm) < 0.999 ? fo : 0; w.t1 = i + 1 < chain.length && vD(chain[i + 1].nrm, w.nrm) < 0.999 ? fo : 0; w.cum = cum; cum += w.L - w.t0 - w.t1; });
    var xs = [], ys = []; els.forEach(function(e){ e.box.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); }); kama.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); });
    var nS = 0; els.forEach(function(e){ if (e.t === "s") nS += e.n; });
    return { o: o, C: C, H: H, n: n, riser: riser, parts: parts, els: els, L: L, W: W, T: T, G: G, chain: chain, inner: inner, posts: Wk.posts, fo: fo, dl: dl, bk: bk, CLR: CLR, kama: kama, kpn: kpn, kup: lt.up,
      bb: [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)], nS: nS, tot: tot };
  }
  /* 側板の面（group の壁の面）に、段板が当たる区間 */
  function pcIvs(M, grp){
    var right = [-grp.nrm[1], grp.nrm[0]], fp = vA(grp.w[0].a, vS(grp.nrm, -(M.fo + 0.05))), base = vD(fp, right), out = [];
    var us = []; grp.w.forEach(function(w){ us.push(vD(w.a, right), vD(w.b, right)); });
    var u0 = Math.min.apply(null, us) - 1, u1 = Math.max.apply(null, us) + 1;
    var one = function(poly, pn, up, j, y, kama){ var iv = lineIn(poly, fp, right); if (!iv.length) return;
      var xk = kama ? PCK.kama : 0, a = Math.max(base + iv[0][0], u0 - xk), b = Math.min(base + iv[iv.length - 1][1], u1 + xk); if (b - a < 0.5) return;
      var da = vD(vA(vA(fp, vS(right, a - base)), vS(pn, -1)), up), db = vD(vA(vA(fp, vS(right, b - base)), vS(pn, -1)), up);
      out.push({ j: j, ua: a, ub: b, un: da <= db ? a : b, y: y, kama: !!kama }); };
    M.T.forEach(function(t){ if (t.poly) one(t.poly, t.pn, t.l1.up, t.j, t.top); });
    one(M.kama, M.kpn, M.kup, M.n, M.H, true);
    return { ivs: out, right: right, u0: u0 + 1, u1: u1 - 1 };
  }
  /* 段鼻の角を結んだ線を、直角に off だけ上へずらした線（両端は長く延ばす）。pts は [u, y]（y は上向き） */
  function offLine(pts, off){
    var n = pts.length, su = pts[n - 1][0] - pts[0][0] < 0 ? -1 : 1, D = [], N = [], out = [];
    for (var i = 0; i + 1 < n; i++){ var d = vN([pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]); D.push(d); N.push(su > 0 ? [-d[1], d[0]] : [d[1], -d[0]]); }
    out.push(vA(vA(pts[0], vS(N[0], off)), vS(D[0], -4000)));
    for (var k = 1; k + 1 < n; k++){
      var p1 = vA(pts[k], vS(N[k - 1], off)), p2 = vA(pts[k], vS(N[k], off)), d1 = D[k - 1], d2 = D[k], den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 1e-6){ out.push(p2); continue; }
      var w = [p2[0] - p1[0], p2[1] - p1[1]], t = (w[0] * d2[1] - w[1] * d2[0]) / den, q = vA(p1, vS(d1, t));
      if (Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]) > Math.abs(off) * 4) out.push(p1, p2); else out.push(q);
    }
    out.push(vA(vA(pts[n - 1], vS(N[n - 2], off)), vS(D[n - 2], 4000)));
    return out;
  }
  /* 外回りの側板の面に当たる、段ごとの段鼻の角（開いた長さ S・高さ y） */
  function pcNoseS(M){
    if (M.noseS) return M.noseS;
    var out = [], one = function(poly, pn, up, j, y, ei){ var best = null;
      M.chain.forEach(function(w){ var fp = vA(w.a, vS(w.nrm, -(M.fo + 0.05))), iv = lineIn(poly, fp, w.dir); if (!iv.length) return;
        [iv[0][0], iv[iv.length - 1][1]].forEach(function(t){ var lo = w.t0 - 0.5, hi = w.L - w.t1 + 0.5; if (t < lo - 0.01 || t > hi + 0.01) return;
          var pt = vA(fp, vS(w.dir, t)), d = vD(vA(pt, vS(pn, -1)), up); if (!best || d < best.d - 1e-6) best = { d: d, S: w.cum + t - w.t0 }; }); });
      if (best) out.push([best.S, y, ei]); };
    M.T.forEach(function(t){ if (t.poly) one(t.poly, t.pn, t.l1.up, t.j, t.top, t.ei); });
    one(M.kama, M.kpn, M.kup, M.n, M.H, -1);
    out.sort(function(a, b){ return a[1] - b[1]; });
    return (M.noseS = out);
  }
  /* 側板1枚の形（開いた長さ S・高さ y）。長さ＝段鼻の線に沿った長さ */
  function pcBoard(M, w){
    var pts = pcNoseS(M); if (pts.length < 2) return null;
    /* CAD-1207：直の側板は真っすぐな1枚の板（直の段の段鼻だけで帯にする）。回りの側板とは柱の芯で突き付け（翔伍 12/19「柱の所で突きつけ」） */
    if (w.t === "s"){ var own = pts.filter(function(p){ return p[2] === w.ei; }); if (own.length >= 2) pts = own; }
    var top = offLine(pts, PCK.hk), bot = offLine(pts, PCK.hk - w.bw), band = top.concat(bot.slice().reverse());
    var s0 = w.cum, s1 = w.cum + w.L - w.t0 - w.t1, rect = [[s0, 0], [s1, 0], [s1, M.H + 60], [s0, M.H + 60], [s0, 0]], poly = null;
    try { poly = biggest(PC.intersection([band.concat([band[0]])], [rect])); } catch(e){ poly = null; }
    if (!poly || poly.length < 3) return null;
    var inW = pts.filter(function(p){ return p[0] >= s0 - 1 && p[0] <= s1 + 1; }), dir = inW.length >= 2 ? vN([inW[inW.length - 1][0] - inW[0][0], inW[inW.length - 1][1] - inW[0][1]]) : [1, 0];
    var pr = poly.map(function(p){ return vD(p, dir); });
    return { poly: poly, len: Math.max.apply(null, pr) - Math.min.apply(null, pr), bw: w.bw, nm: w.nm };
  }
  /* 字を回して書く（縦の寸法・名前） */
  function rtx(R, x, y, t, fs, col, bold){ return R.tx(x, y, t, fs, "middle", col, bold).replace("<text ", '<text transform="rotate(-90 ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')" '); }
  /* 並び寸法（各間の長さ）。字は線の上、入らない時は線の下に */
  function chainDim(R, pl, vals, X, y, fs, col){
    var v = vals.slice().sort(function(a, b){ return a - b; }).filter(function(x, i, a){ return !i || x - a[i - 1] > 0.3; }), g = "", f = R.fh(fs);
    if (v.length < 2) return g;
    g += R.ln(Math.min(X(v[0]), X(v[v.length - 1])), y, Math.max(X(v[0]), X(v[v.length - 1])), y, 0.5, "", "#444");
    v.forEach(function(u){ g += R.ln(X(u), y - 1.6, X(u), y + 1.6, 0.4, "", "#777") + R.ln(X(u) - 0.7, y + 0.7, X(u) + 0.7, y - 0.7, 0.8, "", "#111"); });
    for (var i = 0; i + 1 < v.length; i++){
      var t = fm(v[i + 1] - v[i]), cx = (X(v[i]) + X(v[i + 1])) / 2, room = Math.abs(X(v[i + 1]) - X(v[i])), ok = false;
      var tries = [[cx, y - f * 0.75], [cx, y + f * 0.85], [cx, y - f * 1.9], [cx, y + f * 2.0]];
      for (var k = 0; k < tries.length && !ok; k++){ var bb = pl.box(tries[k][0], tries[k][1], t, f, "middle"); if (pl.free(bb) && (k > 1 || tw(t, f) < room + f * 2.2)){ pl.add(bb); g += R.tx(tries[k][0], tries[k][1], t, fs, "middle", col || "#111"); ok = true; } }
    }
    return g;
  }
  /* 側板の立面図（1つの向きの面） */
  function pcElev(R, M, gi, x0, yB, s, pl, scale){
    var grp = M.G[gi], iv = pcIvs(M, grp), g = "", C = M.C, X = function(u){ return x0 + (u - iv.u0) * s; }, Y = function(y){ return yB - y * s; };
    var topY = M.H + 220, cols = [];
    grp.w.forEach(function(w){ [w.a, w.b].forEach(function(p){ var u = vD(p, iv.right); if (!cols.some(function(c){ return Math.abs(c - u) < 0.5; })) cols.push(u); }); });
    /* 柱（芯の一点鎖線と、柱の面） */
    cols.forEach(function(u){ g += R.ln(X(u), Y(-60), X(u), Y(topY), 0.35, "4 1 0.8 1", "#666");
      [-HP, HP].forEach(function(dx){ var uu = u + dx; if (uu < iv.u0 - HP - 1 || uu > iv.u1 + HP + 1) return; g += R.ln(X(uu), Y(0), X(uu), Y(topY - 60), 0.45, "", "#333"); }); });
    g += R.ln(X(iv.u0) - 3, Y(0), X(iv.u1) + 3, Y(0), 0.6, "", "#111");
    g += R.ln(X(iv.u0) - 3, Y(M.H), X(iv.u1) + 3, Y(M.H), 0.35, "1.2 0.8", "#666");
    /* 側板 */
    var boards = [];
    grp.w.forEach(function(w){ var b = pcBoard(M, w); if (!b) return; boards.push(b);
      var ua = vD(w.a, iv.right), sg = vD(w.dir, iv.right) < 0 ? -1 : 1, U = function(S){ return ua + sg * (S - w.cum + w.t0); };
      g += R.path("M" + b.poly.map(function(p){ return X(U(p[0])).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "#F3E9D8", "#5C4A2E", 0.6); });
    /* 段板（黒い太い線）と段の番号 */
    var bars = iv.ivs.slice().sort(function(a, b){ return a.j - b.j; });
    bars.forEach(function(v){ g += R.rect(X(Math.min(v.ua, v.ub)), Y(v.y), Math.abs(v.ub - v.ua) * s, Math.max(0.6, C.T * s), "#111", "none", 0.1); });
    bars.forEach(function(v){ var cx = X((v.ua + v.ub) / 2), f = R.fh(7), t = String(v.j), ok = false, tr = [[cx, Y(v.y) - f * 0.9], [X(v.un) + (v.un === Math.min(v.ua, v.ub) ? -1 : 1) * f * 0.9, Y(v.y) - f * 0.9], [cx, Y(v.y) - f * 2.0]];
      for (var k = 0; k < tr.length && !ok; k++){ var bb = pl.box(tr[k][0], tr[k][1], t, f, "middle"); if (pl.free(bb)){ pl.add(bb); g += R.tx(tr[k][0], tr[k][1], t, 7, "middle", "#111", true); ok = true; } } });
    /* 寸法：段（直の線の位置）・柱の芯 */
    var sv = [];
    M.els.forEach(function(e, ei){ if (e.t !== "s" || !grp.w.some(function(w){ return w.ei === ei; })) return; for (var k = 0; k <= e.n; k++) sv.push(vD(vA(e.A, vS(e.h, e.td * k)), iv.right)); });
    sv = sv.filter(function(u){ return u >= iv.u0 - 0.5 && u <= iv.u1 + 0.5; });
    var y1 = Y(0) + 4.2, y2 = y1 + 6.2;
    if (sv.length > 1) g += chainDim(R, pl, sv, X, y1, 7);
    g += chainDim(R, pl, cols, X, sv.length > 1 ? y2 : y1, 7);
    return { g: g, boards: boards, w: (iv.u1 - iv.u0) * s, yBot: (sv.length > 1 ? y2 : y1) + 3.5, iv: iv };
  }
  /* 平面図 */
  function pcPlan(R, M, x0, y0, s, pl){
    var C = M.C, g = "", bb = M.bb, X = function(x){ return x0 + (x - bb[0]) * s; }, Y = function(y){ return y0 + (y - bb[1]) * s; };
    var D = function(P){ return "M" + P.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z"; };
    /* 段板の乗る所（薄い色）・上段框 */
    g += R.path(D(M.CLR), "#FBFAF6", "none", 0.1);
    g += R.path(D(M.kama), "#EFEFEF", "#555", 0.45);
    /* 側板（ささら） */
    M.W.forEach(function(w){
      var f1 = M.fo, f2 = C.soto === "ate" ? M.fo : M.fo - C.st, a1 = vA(w.a, vS(w.nrm, -f1)), b1 = vA(w.b, vS(w.nrm, -f1)), a2 = vA(w.a, vS(w.nrm, -f2)), b2 = vA(w.b, vS(w.nrm, -f2));
      if (C.soto !== "ate") g += R.path(D([a1, b1, b2, a2]), "#E8D9BF", "#5C4A2E", 0.4);
      g += R.ln(X(w.a[0]), Y(w.a[1]), X(w.b[0]), Y(w.b[1]), 0.35, "4 1 0.8 1", "#777"); });
    /* 段の線 */
    M.L.forEach(function(ln){ var e = vA(ln.p, vS(ln.d, ln.ln)); g += R.ln(X(ln.p[0]), Y(ln.p[1]), X(e[0]), Y(e[1]), ln.top ? 0.7 : 0.55, "", "#111"); });
    /* 柱（⊠） */
    var cp = []; M.W.forEach(function(w){ [w.a, w.b].forEach(function(p){ if (!cp.some(function(q){ return Math.hypot(q[0] - p[0], q[1] - p[1]) < 1; })) cp.push(p); }); });
    M.posts.forEach(function(p){ if (!cp.some(function(q){ return Math.hypot(q[0] - p[0], q[1] - p[1]) < 1; })) cp.push(p); });
    cp.forEach(function(p){ var a = X(p[0] - HP), b = Y(p[1] - HP), z = 2 * HP * s; g += R.rect(a, b, z, z, "#fff", "#111", 0.5) + R.ln(a, b, a + z, b + z, 0.35) + R.ln(a + z, b, a, b + z, 0.35); });
    /* 段の番号 */
    M.T.forEach(function(t){ if (!t.poly) return; var c = cen(t.poly), f = R.fh(7.5), tx = String(t.j), q = [X(c[0]), Y(c[1])], bb2 = pl.box(q[0], q[1], tx, f, "middle"); if (!pl.free(bb2)) return; pl.add(bb2); g += R.tx(q[0], q[1], tx, 7.5, "middle", "#111", true); });
    var kc = cen(M.kama), kb = pl.box(X(kc[0]), Y(kc[1]), String(M.n), R.fh(7.5), "middle"); if (pl.free(kb)){ pl.add(kb); g += R.tx(X(kc[0]), Y(kc[1]), String(M.n), 7.5, "middle", "#111", true); }
    /* 上がり口の矢印 */
    var l0 = M.L[0], mid = vA(l0.p, vS(l0.d, 455)), ta = vA(mid, vS(l0.up, -400)), tb = vA(mid, vS(l0.up, -15)), ah = vS(l0.up, -70), pp = vS(l0.d, 40);
    g += R.ln(X(ta[0]), Y(ta[1]), X(tb[0]), Y(tb[1]), 0.5) + R.path(D([tb, vA(vA(tb, ah), pp), vA(vA(tb, ah), vS(pp, -1))]), "#111", "#111", 0.3);
    var up = vA(ta, vS(l0.up, -75)), ub = pl.box(X(up[0]), Y(up[1]), "UP", R.fh(7), "middle"); pl.add(ub); g += R.tx(X(up[0]), Y(up[1]), "UP", 7, "middle", "#111", true);
    /* 側板の名前と寸法（壁の外側） */
    var lines = [];
    M.chain.concat(M.inner).forEach(function(w){ var off = vD(w.a, w.nrm), ln = null;
      lines.forEach(function(q){ if (vD(q.nrm, w.nrm) > 0.999 && Math.abs(q.off - off) < 1) ln = q; }); if (!ln){ ln = { nrm: w.nrm, off: off, w: [] }; lines.push(ln); } ln.w.push(w); });
    lines.forEach(function(ln){
      var dir = [-ln.nrm[1], ln.nrm[0]], vert = Math.abs(ln.nrm[0]) > 0.5, o1 = HP * s + 3.2, o2 = o1 + 4.6, vals = [];
      ln.w.forEach(function(w){ vals.push(vD(w.a, dir), vD(w.b, dir)); });
      var P = function(u, o){ var p = vA(vS(dir, u), vS(ln.nrm, ln.off)); return [X(p[0]) + ln.nrm[0] * o, Y(p[1]) + ln.nrm[1] * o]; };
      ln.w.forEach(function(w){ var um = (vD(w.a, dir) + vD(w.b, dir)) / 2, q = P(um, o1), t = "側板" + w.nm, f = R.fh(7), wd = tw(t, f);
        var bx = vert ? [q[0] - f * 0.55, q[1] - wd / 2, q[0] + f * 0.55, q[1] + wd / 2] : pl.box(q[0], q[1], t, f, "middle"); pl.add(bx);
        g += vert ? rtx(R, q[0], q[1], t, 7, "#5C4A2E", true) : R.tx(q[0], q[1], t, 7, "middle", "#5C4A2E", true); });
      var v = vals.slice().sort(function(a, b){ return a - b; }).filter(function(x, i, a){ return !i || x - a[i - 1] > 0.3; });
      var a0 = P(v[0], o2), a1 = P(v[v.length - 1], o2); g += R.ln(a0[0], a0[1], a1[0], a1[1], 0.5, "", "#444");
      v.forEach(function(u){ var q = P(u, o2); g += R.ln(q[0] - 0.7, q[1] + 0.7, q[0] + 0.7, q[1] - 0.7, 0.8); });
      for (var i = 0; i + 1 < v.length; i++){ var q = P((v[i] + v[i + 1]) / 2, o2 + 2.2), t = fm(v[i + 1] - v[i]), f = R.fh(7), wd = tw(t, f);
        var bx = vert ? [q[0] - f * 0.55, q[1] - wd / 2, q[0] + f * 0.55, q[1] + wd / 2] : pl.box(q[0], q[1], t, f, "middle"); if (!pl.free(bx)) continue; pl.add(bx);
        g += vert ? rtx(R, q[0], q[1], t, 7) : R.tx(q[0], q[1], t, 7); }
    });
    return g;
  }
  function pcShape(M){
    var o = [], tl = function(n){ return (n < 10 ? "0" : "") + n; };
    M.parts.forEach(function(q){ if (q.t === "s"){ if (q.n > 0) o.push("直" + tl(q.n) + "段"); } else o.push(q.kind === 1 ? "踊り場" : (q.dir === "R" ? "廻り右" : "廻り左") + tl(q.kind) + "段"); });
    return o.join("・");
  }
  /* 段板（直）・蹴込み板（直）の寸法 */
  function pcSizes(M){
    var C = M.C, Lk = MW - 2 * M.fo, Lc = C.soto === "ate" ? Lk : Lk + 2 * C.sd, td = 227.5;
    M.els.forEach(function(e){ if (e.t === "s"){ td = e.td; } });
    var D = td + C.p + (C.kk !== "omote" ? C.t : 0), Hk = C.kk !== "omote" ? M.riser - C.T : M.riser;
    var nK = 1; M.L.forEach(function(ln){ if (ln.s && !ln.top) nK++; });
    return { Lk: Lk, Lc: Lc, D: D, td: td, Hk: Hk, nF: M.nS, nK: nK };
  }
  function pcTable(R, rows, x0, y0, w, c1){
    var g = "", y = y0, rh = 5.2;
    rows.forEach(function(r){
      if (r.h){ g += R.rect(x0, y, w, rh, "#EEEEEE", "#111", 0.5) + R.tx(x0 + w / 2, y + rh / 2, r.h, 7.5, "middle", "#111", true); y += rh; return; }
      g += R.rect(x0, y, w, rh, "#fff", "#111", 0.35) + R.ln(x0 + c1, y, x0 + c1, y + rh, 0.35);
      g += R.tx(x0 + 1.2, y + rh / 2, r[0], 7, "start") + R.tx(x0 + c1 + 1.2, y + rh / 2, r[1], 7, "start", r[2] || "#111"); y += rh; });
    return { g: g, y: y };
  }
  function pcHead(R, t1, t2){ return R.tx(2, 4, t1, 12, "start", "#111", true) + R.tx(2, 10.5, t2, 7.5, "start", "#333"); }
  function pcSheet(si, ty){
    var W = 386, Hs = 228, R = mkR(true, 1), M = pcModel(si), g = "", title = ty === "db" ? "段板の図" : "階段プレカット図";
    if (!M) return { g: R.tx(190, 110, "階段の形が読めません（図面の階段を置き直してください）", 8), W: W, H: Hs, info: { title: title, fit: true } };
    if (ty === "db") return dbSheet(si, M, R, W, Hs);
    var C = M.C, Z = pcSizes(M), pl = new Placer();
    g += pcHead(R, "階段プレカット図　" + pcShape(M) + "　上り切り" + M.n + "段", "柱の芯（910）から。段の線＝" + (C.conv === "kekomi" ? "蹴込芯" : "段鼻芯") + "。黒い太い線＝段板（上の面が段の高さ）。茶色＝側板（ささら）。番号は下からの段。寸法はピッタリ（逃げなし）。");
    /* 右の表 */
    var TW = 80, TX = W - TW - 1, rows = [{ h: "【基本条件】" }, ["階高", fi(M.H) + " mm"], ["柱芯々", "910 mm"], ["柱角", "105 mm"], ["PB厚", fm(BD) + " mm"],
      { h: "【詳細条件】" }, ["上り切り", M.n + "段"], ["蹴上げ", fm(M.riser) + " mm"], ["踏面", fm(Z.td) + " mm"], ["鼻の出", fm(C.p) + " mm"], ["踏板厚", fm(C.T) + " mm"],
      ["側板（ささら）", C.soto === "ate" ? "無し（ボードに当てる）" : fm(C.st) + " mm・" + (C.soto === "jika" ? "柱に直貼り" : "ボードの上")], ["差し込み", C.soto === "ate" ? "—" : fm(C.sd) + " mm"],
      ["蹴込板厚", fm(C.t) + " mm"], ["線の芯", C.conv === "kekomi" ? "蹴込芯" : "段鼻芯"], ["蹴込板", C.kk === "omote" ? "段板の後ろに付く" : "段板の上に乗る"],
      ["側板の上の出", "段鼻から直角に" + PCK.hk], ["形状", pcShape(M)],
      { h: "【部材】寸法はピッタリ" }];
    if (Z.nF) rows.push(["踏板（直）", fm(Z.Lc) + "×" + fm(Z.D) + "×" + fm(C.T) + "　" + Z.nF + "枚"]);
    rows.push(["蹴込板（直）", fm(Z.Lc) + "×" + fm(Z.Hk) + "×" + fm(C.t) + "　" + Z.nK + "枚"]);
    var wk = {}; M.els.forEach(function(e){ if (e.t === "m"){ var k = e.kind === 1 ? "踊り場板" : e.kind + "段廻り（" + (e.dir === "R" ? "右" : "左") + "）"; wk[k] = (wk[k] || 0) + 1; } });
    Object.keys(wk).forEach(function(k){ rows.push([k.indexOf("踊") === 0 ? "踊り場板" : "廻り段板", k.replace("踊り場板", "910角") + "　" + wk[k] + "組"]); });
    rows.push(["上段框", "長さ" + fm(Z.Lc) + "×厚" + fm(C.T) + "　1枚"]);
    /* 立面（上）と平面（下）の大きさ */
    var gw = M.G.map(function(gp){ var right = [-gp.nrm[1], gp.nrm[0]], us = []; gp.w.forEach(function(w){ us.push(vD(w.a, right), vD(w.b, right)); }); return Math.max.apply(null, us) - Math.min.apply(null, us); });
    var gap = 16, avW = TX - 4 - gap * Math.max(0, M.G.length - 1) - 14, pw = M.bb[2] - M.bb[0], ph = M.bb[3] - M.bb[1];
    var sumW = gw.reduce(function(a, b){ return a + b; }, 0) || 1;
    var f8 = R.fh(8), f7 = R.fh(7), mT = 3.2 + 4.6 + 2.2 + f7 + 1.5, mB = mT + f8 * 1.6;   /* 平面の上・下に要る所（名前・寸法・図の名前） */
    var s = Math.min(avW / sumW, (TX - 30) / pw, (Hs - 2 - 16 - 14 - f8 * 1.2 - mT - f7 - f8 * 1.6 - 2 * f7 - 3) / (M.H + 220 + ph + 2 * HP + 480), 0.06);
    /* 立面：平面の左から右の順（外の壁の真ん中の x） */
    var order = M.G.map(function(gp, i){ var xs = 0; gp.w.forEach(function(w){ xs += (w.a[0] + w.b[0]) / 2; }); return { i: i, x: xs / gp.w.length }; }).sort(function(a, b){ return a.x - b.x; });
    var totW = sumW * s + gap * Math.max(0, M.G.length - 1), ex = Math.max(4, (TX - 14 - totW) / 2), yB = 16 + (M.H + 220) * s, yBot = yB, yTtl = yB, boards = [];
    order.forEach(function(q){
      var r = pcElev(R, M, q.i, ex, yB, s, pl); g += r.g; boards = boards.concat(r.boards); yBot = Math.max(yBot, r.yBot);
      var nm = "側板" + M.G[q.i].w.map(function(w){ return w.nm; }).join("") + "立面図", bx = pl.box(ex + r.w / 2, r.yBot + f8 * 0.6, nm, f8, "middle"); pl.add(bx);
      g += R.tx(ex + r.w / 2, r.yBot + f8 * 0.6, nm, 8, "middle", "#111", true); yTtl = Math.max(yTtl, r.yBot + f8 * 1.2);
      q.x1 = ex + r.w; ex += r.w + gap; });
    /* 階高の目盛り（いちばん右の立面の右） */
    var vx = order.length ? order[order.length - 1].x1 + 7 : TX - 10;
    g += R.ln(vx, yB, vx, yB - M.H * s, 0.5, "", "#444");
    for (var k = 0; k <= M.n; k++){ var yy = yB - k * M.riser * s; g += R.ln(vx - 1.1, yy, vx + 1.1, yy, k === 0 || k === M.n ? 0.6 : 0.35, "", "#444"); }
    g += R.path("M" + (vx - 1.4).toFixed(2) + "," + (yB - M.H * s - 2.4).toFixed(2) + "L" + (vx + 1.4).toFixed(2) + "," + (yB - M.H * s - 2.4).toFixed(2) + "L" + vx.toFixed(2) + "," + (yB - M.H * s).toFixed(2) + "Z", "#111", "#111", 0.2);
    g += R.path("M" + (vx - 1.4).toFixed(2) + "," + (yB - 2.4).toFixed(2) + "L" + (vx + 1.4).toFixed(2) + "," + (yB - 2.4).toFixed(2) + "L" + vx.toFixed(2) + "," + yB.toFixed(2) + "Z", "#111", "#111", 0.2);
    var lab = function(x, y, t, fs){ var bx = [x - R.fh(fs) * 0.55, y - tw(t, R.fh(fs)) / 2, x + R.fh(fs) * 0.55, y + tw(t, R.fh(fs)) / 2]; if (!pl.free(bx)) return ""; pl.add(bx); return rtx(R, x, y, t, fs); };
    g += lab(vx + 2.6, yB - M.H * s / 2, "階高 " + fi(M.H), 7.5) + lab(vx - 2.6, yB - M.riser * s * 1.5 - 10, "蹴上げ " + fm(M.riser) + "×" + M.n, 7);
    var tf = R.tx(vx + 2.2, yB - M.H * s - 3.6, "2FL", 6.5, "start", "#333") + R.tx(vx + 2.2, yB + 1.6, "1FL", 6.5, "start", "#333"); g += tf;
    /* 平面 */
    var py = yTtl + mT + HP * s + 330 * s * Math.max(0, -M.L[0].up[1]) * 0, px = Math.max(16, (TX - pw * s) / 2);
    /* 上がり口の矢印が上・左・右に出る時は、その分あける */
    var l0 = M.L[0], arw = 480 * s + f7; if (l0.up[1] > 0.5) py += arw; if (l0.up[0] > 0.5) px = Math.max(px, 16 + arw); if (l0.up[0] < -0.5) px = Math.min(px, TX - 16 - arw - pw * s);
    g += pcPlan(R, M, px, py, s, pl);
    var pnm = "平面図（上から見た図）", pyN = py + ph * s + Math.max(HP * s + 10 + f7, l0.up[1] < -0.5 ? 480 * s + f7 * 1.2 : 0) + f8 * 0.9, pbx = pl.box(px + pw * s / 2, pyN, pnm, f8, "middle");
    if (!pl.free(pbx)){ pyN += f8 * 1.4; pbx = pl.box(px + pw * s / 2, pyN, pnm, f8, "middle"); } pl.add(pbx); g += R.tx(px + pw * s / 2, pyN, pnm, 8, "middle", "#111", true);
    /* 側板の長さ（目安）を表に */
    if (boards.length) rows.push({ h: "【側板】柱の芯で突き付け（長さは目安）" });
    boards.forEach(function(b){ rows.push(["側板" + b.nm, "長さ" + fi(Math.ceil(b.len)) + "×幅" + b.bw, "#5C4A2E"]); });
    var tb = pcTable(R, rows, TX, 15, TW, 27); g += tb.g;
    return { g: '<g class="kd1202">' + g + '</g>', W: W, H: Hs, info: { title: title, fit: true } };
  }
  /* 段板の図：直の踏板・蹴込み板と、回りの段板を全部 */
  function dbRect(R, x0, y0, w, hgt, ttl, info, L, Dp, cutU, visU, vLines, vVals, m){
    var g = "", pl = new Placer(), f = R.fh(8);
    g += R.tx(x0 + 1, y0 + 2.6, ttl, 10, "start", "#111", true) + R.tx(x0 + 1, y0 + 7.2, info, 7, "start", "#333");
    var mgS = 15, mgB = 14.5, aw = w - mgS - 6, ah = hgt - 10.5 - mgB - 8, s = Math.min(aw / L, ah / Dp, 0.26);
    var bx = x0 + mgS + (aw - L * s) / 2, by = y0 + 10.5 + 5 + (ah - Dp * s) / 2 + Dp * s, X = function(u){ return bx + u * s; }, Y = function(v){ return by - v * s; };
    g += R.rect(X(0), Y(Dp), L * s, Dp * s, "#FBF3E4", "#111", 1.3);
    visU.forEach(function(u){ g += R.ln(X(u), Y(0), X(u), Y(Dp), 0.6, "1.2 0.8", CO.apex); });
    (vLines || []).forEach(function(v){ g += R.ln(X(0), Y(v[0]), X(L), Y(v[0]), 0.5, "1.2 0.8", "#777"); var bb = pl.box(X(L / 2), Y(v[0]) - f * 0.7, v[1], R.fh(7), "middle"); if (pl.free(bb)){ pl.add(bb); g += R.tx(X(L / 2), Y(v[0]) - f * 0.7, v[1], 7, "middle", "#555"); } });
    var itU = cutU.map(function(u){ return { v: u, txt: fm(u) }; }), itV = vVals.map(function(v){ return { v: v, txt: fm(v) }; });
    g += axisDims(R, pl, { P: function(u){ return [X(u), Y(0)]; }, sn: [0, 1], off: 3.2, items: itU, fs: 8, rot: true });
    g += axisDims(R, pl, { P: function(v){ return [X(0), Y(v)]; }, sn: [-1, 0], off: 3.2, items: itV, fs: 8 });
    g += '<circle cx="' + X(0).toFixed(2) + '" cy="' + Y(0).toFixed(2) + '" r="0.8" fill="#111"/>';
    if (m){ var t = m, bb2 = pl.box(X(L / 2), Y(0) - f * 0.8, t, R.fh(7), "middle"); if (pl.free(bb2)){ pl.add(bb2); g += R.tx(X(L / 2), Y(0) - f * 0.8, t, 7, "middle", "#9A5B00", true); } }
    return g;
  }
  function dbWind(R, G, t, x0, y0, w, hgt){
    var T = treadGeo(G, t), g = "", m = G.m; if (!T) return R.tx(x0 + w / 2, y0 + hgt / 2, "この段板は描けません", 8);
    g += R.tx(x0 + 1, y0 + 2.6, stepName(t), 10, "start", "#111", true) + R.tx(x0 + 1, y0 + 7.2, treadInfo(T, t), 7, "start", "#333");
    var mgS = 15, mgB = 14.5, ax0 = x0 + (m > 0 ? mgS : 3), aw = w - mgS - 6, ah = hgt - 10.5 - mgB - 8, s = Math.min(aw / T.umax, ah / T.vmax, 0.26);
    var ay1 = y0 + 10.5 + 5 + (ah - T.vmax * s) / 2 + T.vmax * s; ax0 += (aw - T.umax * s) / 2;
    var bx = m > 0 ? ax0 : ax0 + T.umax * s, X = function(u){ return bx + m * u * s; }, Y = function(v){ return ay1 - v * s; }, pl = new Placer();
    var poly = T.pts.map(function(p){ return [p.u, p.v]; });
    g += R.path("M" + poly.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "#FBF3E4", "#111", 1.3);
    if (T.ks.length > 2) g += R.path("M" + T.ks.map(function(p){ return X(p[0]).toFixed(2) + "," + Y(p[1]).toFixed(2); }).join("L") + "Z", "none", CO.apex, 0.6, "1.2 0.8");
    var itU = [{ v: 0, txt: "0" }], itV = [{ v: 0, txt: "0" }], addI = function(arr, v, from){ if (!arr.some(function(q){ return Math.abs(q.v - v) < 0.3; })) arr.push({ v: v, txt: fm(v), from: from, dash: "0.6 0.6" }); };
    T.pts.forEach(function(p){ addI(itU, p.u, [X(p.u), Y(p.v)]); addI(itV, p.v, [X(p.u), Y(p.v)]); });
    g += axisDims(R, pl, { P: function(u){ return [X(u), Y(0)]; }, sn: [0, 1], off: 3.2, items: itU, fs: 8, rot: true });
    g += axisDims(R, pl, { P: function(v){ return [X(0), Y(v)]; }, sn: [-m, 0], off: 3.2, items: itV, fs: 8 });
    g += '<circle cx="' + X(0).toFixed(2) + '" cy="' + Y(0).toFixed(2) + '" r="0.8" fill="#111"/>';
    var f = R.fh(7), nb = pl.box(X(T.umax / 2), Y(0) - f * 0.9, "段鼻", f, "middle"); if (pl.free(nb)){ pl.add(nb); g += R.tx(X(T.umax / 2), Y(0) - f * 0.9, "段鼻", 7, "middle", "#9A5B00", true); }
    return g;
  }
  function dbSheet(si, M, R, W, Hs){
    var C = M.C, Z = pcSizes(M), g = "", items = [];
    g += pcHead(R, "段板の図　" + pcShape(M), "太い線＝切る線（ささらへ差し込む分まで）。青い点線＝見える所（化粧）。数字は板の角（●＝0）から追った寸法。段鼻を下にして、上から見た形。寸法はピッタリ（逃げなし）。");
    if (Z.nF) items.push({ k: "f" });
    items.push({ k: "k" });
    posts().forEach(function(p){ if (p.si !== si) return; var G = build(p, C); G.list.forEach(function(t){ if (!t.straight) items.push({ k: "w", G: G, t: t }); }); });
    var n = items.length, cols = n <= 2 ? n : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), cw = W / cols, ch = (Hs - 15) / rows;
    var cutU = C.soto === "ate" ? [0, Z.Lc] : [0, C.sd, C.sd + Z.Lk, Z.Lc], visU = C.soto === "ate" ? [] : [C.sd, C.sd + Z.Lk];
    items.forEach(function(it, i){
      var x0 = (i % cols) * cw, y0 = 15 + Math.floor(i / cols) * ch;
      if (i % cols) g += R.ln(x0, y0 + 2, x0, y0 + ch - 2, 0.3, "0.6 0.8", "#aaa");
      if (i >= cols && i % cols === 0) g += R.ln(2, y0, W - 2, y0, 0.3, "0.6 0.8", "#aaa");
      if (it.k === "f"){
        var vl = [[C.p, "下の蹴込み板の表"]]; if (C.kk !== "omote") vl.push([Z.D - C.t, "上の蹴込み板の表"]);
        g += dbRect(R, x0 + 2, y0 + 2, cw - 4, ch - 4, "踏板（直）×" + Z.nF + "枚", "切る " + fm(Z.Lc) + "×" + fm(Z.D) + "　厚" + fm(C.T) + "　見える所 " + fm(Z.Lk) + "　踏面" + fm(Z.td) + "＋鼻の出" + fm(C.p) + (C.kk !== "omote" ? "＋蹴込" + fm(C.t) : ""), Z.Lc, Z.D, cutU, visU, vl, [0, C.p, Z.D - (C.kk !== "omote" ? C.t : 0), Z.D].filter(function(v, k, a){ return a.indexOf(v) === k; }), "段鼻");
      } else if (it.k === "k"){
        g += dbRect(R, x0 + 2, y0 + 2, cw - 4, ch - 4, "蹴込板（直）×" + Z.nK + "枚", "切る " + fm(Z.Lc) + "×" + fm(Z.Hk) + "　厚" + fm(C.t) + "　高さ＝蹴上げ" + fm(M.riser) + (C.kk !== "omote" ? "−踏板" + fm(C.T) : ""), Z.Lc, Z.Hk, cutU, visU, [], [0, Z.Hk], "");
      } else g += dbWind(R, it.G, it.t, x0 + 2, y0 + 2, cw - 4, ch - 4);
    });
    return { g: '<g class="kd1202">' + g + '</g>', W: W, H: Hs, info: { title: "段板の図", fit: true } };
  }

  /* ---------- 選ぶ画面・大きく見る画面（図面集の上に重ねる） ---------- */
  function ovl(html){ var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center";
    ov.innerHTML = '<div style="background:#fff;width:100%;max-width:680px;max-height:92vh;overflow:auto;border-radius:14px 14px 0 0;padding:14px 14px 22px;font-size:15px;color:#111">' + html + '</div>'; document.body.appendChild(ov);
    ov.onclick = function(e){ if (e.target === ov) ov.remove(); }; return ov; }
  var BT = function(on){ return "font-size:14px;padding:9px 11px;border-radius:8px;border:1.5px solid " + (on ? "#1f4e8c" : "#ccc") + ";background:" + (on ? "#e8f0fb" : "#fff") + ";font-weight:" + (on ? 700 : 400) + ";color:#111"; };
  function sotoPic(C){   /* 外側の納めの断面（上から見た図）：切る線と見える所 */
    var R = mkR(false, 1.5), g = "", x = 6, y0 = 6, hh = 26, pw = 14, bw = C.soto === "jika" ? 0 : 4.2, sw = C.soto === "ate" ? 0 : C.st * 0.34, sd = C.soto === "ate" ? 0 : C.sd * 0.34;
    g += R.rect(x, y0, pw, hh, "#EADBC0", "#111", 0.8) + R.tx(x + pw / 2, y0 + hh / 2, "柱", 7);
    var xb = x + pw; if (bw){ g += R.rect(xb, y0, bw, hh, "#DDD", "#111", 0.6); g += R.tx(xb + bw / 2, y0 - 2.6, "ボード", 6); }
    var xs = xb + bw; if (sw){ g += R.rect(xs, y0, sw, hh, "#F3E3C3", "#111", 0.8); g += R.tx(xs + sw / 2, y0 + hh + 2.8, "ささら " + fm(C.st), 6.5); }
    var xk = xs + sw, xc = xk - sd;
    g += R.rect(xc, y0 + 8, 70 - xc, 10, "#FBF3E4", "#111", 1.2) + R.tx(52, y0 + 13, "段板", 7);
    g += R.ln(xk, y0 - 1, xk, y0 + hh + 1, 0.6, "1.2 0.8", CO.apex) + R.tx(xk + 1.2, y0 + 3, "見える所（化粧）", 6.5, "start", CO.apex);
    if (sd) g += R.tx(xc - 0.5, y0 + 22.5, "切る線（差し込み " + fm(C.sd) + "）", 6.5, "start", "#111");
    else g += R.tx(xk + 1.2, y0 + 22.5, "切る線＝見える所", 6.5, "start", "#111");
    return '<svg viewBox="0 0 96 40" style="display:block;width:100%;max-width:420px;margin:6px auto 0">' + g + '</svg>';
  }
  function pick(redo){
    var C = conf(), s = st(); if (!s) return;
    var row = function(ttl, key, opts){ return '<div style="margin-top:12px;font-weight:700">' + ttl + '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">' + opts.map(function(o){ return '<button type="button" data-k="' + key + '" data-v="' + o[0] + '" style="' + BT(C[key] === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div>'; };
    var num = function(key, lb){ return '<label style="display:flex;flex-direction:column;gap:3px;font-size:12px;color:#555">' + lb + '<input data-n="' + key + '" type="number" inputmode="decimal" value="' + fm(C[key]) + '" style="font-size:16px;padding:7px 8px;border-radius:8px;border:1.5px solid #ccc;width:100%;box-sizing:border-box;color:#111"></label>'; };
    var h = '<div style="display:flex;align-items:center;margin-bottom:4px"><b style="flex:1;font-size:17px">階段の納め（回りの柱と段板）</b><button type="button" data-x style="font-size:15px;padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#111">閉じる</button></div>';
    h += '<div style="font-size:12px;color:#555">' + (ST ? "蹴上げ・回りの形は、巻物の欄で入れた物です。" : "蹴上げ・段数・2段廻りか3段廻りかは、図面の階段から読んでいます。") + '寸法はピッタリ（逃げなし）で出します。</div>';
    h += row("放射の線（柱の芯から出る線）", "conv", [["kekomi", "蹴込芯（蹴込み板の芯）"], ["hana", "段鼻芯（段鼻）"]]);
    h += row("蹴込み板", "kk", [["ura", "段板の上に乗る"], ["omote", "段板の後ろに付く"]]);
    h += '<div style="font-size:12px;color:#555;margin-top:4px">' + (C.kk === "omote" ? "段板は蹴込み板の表で止まる。" : "段板は蹴込み板の裏まで延びる。") + '</div>';
    h += row("外側（壁の側）の納め", "soto", [["board", "ささら（ボードの上に貼る）"], ["jika", "ささら（柱に直貼り）"], ["ate", "ボードに当てる（ささら無し）"]]);
    h += sotoPic(C);
    h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">' + (C.soto === "ate" ? "" : num("st", "ささらの厚み") + num("sd", "ささらへ差し込む深さ")) + num("d", "柱へ差し込む深さ") + num("T", "踏板の厚み") + num("p", "段鼻の出") + num("t", "蹴込み板の厚み") + num("fin", "1階の床の仕上げの厚み") + '</div>';
    h += '<div data-err style="font-size:13px;color:#C62828;min-height:18px;margin-top:6px"></div>';
    var ov = ovl(h), err = ov.querySelector("[data-err]");
    var put = function(k, v){ if (!ST){ try { if (typeof pushUndo === "function") pushUndo(); } catch(e){} } s.kd1199 = s.kd1199 || {}; if (v === DEF[k]) delete s.kd1199[k]; else s.kd1199[k] = v; try { if (ST){ if (ST.save) ST.save(); } else if (typeof save === "function") save(); } catch(e){} try { redo(); } catch(e){} };
    ov.querySelector("[data-x]").onclick = function(){ ov.remove(); };
    ov.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ put(b.dataset.k, b.dataset.v); ov.remove(); pick(redo); }; });
    ov.querySelectorAll("[data-n]").forEach(function(inp){ inp.onchange = function(){ var k = inp.dataset.n, v = parseFloat(inp.value);
      if (!isFinite(v) || v < LIM[k][0] || v > LIM[k][1]){ err.textContent = "この数字は " + LIM[k][0] + "〜" + LIM[k][1] + " の間で入れてください。"; inp.style.borderColor = "#C62828"; return; }
      if (k === "sd" && v > conf().st - 3){ err.textContent = "ささらの厚みより 3mm 以上浅くしてください（突き抜けます）。"; inp.style.borderColor = "#C62828"; return; }
      err.textContent = ""; put(k, v); ov.remove(); pick(redo); }; });
  }
  /* host を渡すと、その中に描く（大工用の画面の中。CAD-1200）。無ければ下から出る画面 */
  function view(pi, mode0, host){
    var post = (pi && typeof pi === "object") ? pi : posts()[pi]; if (!post) return;   /* CAD-1202：巻物からは柱（post）をそのまま渡す */
    var cur = null, wcur = null, mode = mode0 || "p", ov = host ? null : ovl('<div data-body></div>'), body = host || ov.querySelector("[data-body]");
    var draw = function(){
      var C = conf(), G = build(post, C), L = G.list; if (cur == null || !L[cur]) cur = L[0].straight && L[1] ? 1 : 0;
      var t = L[cur]; if (t.straight && mode === "t") mode = "p";
      var SS = null; try { SS = sasara(post, G, C); } catch(e){ SS = null; }
      var R = mkR(false, 1.45), h = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b style="flex:1;font-size:17px">' + (mode === "s" ? "ささら（壁ごとの刻み）" : esc(stepName(t))) + '</b>' + (host ? '<button type="button" data-pk style="font-size:14px;padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#111;font-weight:700">納めを選ぶ</button>' : '<button type="button" data-x style="font-size:15px;padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#111">閉じる</button>') + '</div>';
      h += '<div style="display:flex;gap:6px;margin:2px 0 8px"><button type="button" data-m="p" style="' + BT(mode === "p") + '">柱の欠き</button><button type="button" data-m="t" style="' + BT(mode === "t") + '">段板</button><button type="button" data-m="s" style="' + BT(mode === "s") + '">ささら</button></div>';
      var wsel = null;
      if (mode === "s"){
        if (SS && SS.length){ if (!SS.some(function(q){ return q.id === wcur; })) wcur = SS[0].id; wsel = SS.filter(function(q){ return q.id === wcur; })[0];
          h += '<div style="display:flex;flex-wrap:wrap;gap:6px">' + SS.map(function(q){ return '<button type="button" data-w="' + q.id + '" style="' + BT(q.id === wcur) + '">' + q.nm + '</button>'; }).join("") + '</div>'; }
      } else {
        var LL = mode === "t" ? L.map(function(q, i){ return [q, i]; }).filter(function(x){ return !x[0].straight; }) : L.map(function(q, i){ return [q, i]; });
        if (mode === "t" && t.straight && LL.length){ cur = LL[0][1]; t = L[cur]; }
        h += '<div style="display:flex;flex-wrap:wrap;gap:6px">' + LL.map(function(x){ return '<button type="button" data-i="' + x[1] + '" style="' + BT(x[1] === cur) + '">' + x[0].nm + '</button>'; }).join("") + '</div>';
      }
      h += '<svg viewBox="0 0 110 62" style="display:block;width:100%;max-width:300px;margin:8px auto 0;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif">' + keyPlan(mkR(false, 1.2), G, C, G.sweep >= 180 ? 55 : (G.m > 0 ? 70 : 40), 49, G.sweep >= 180 ? 0.045 : 0.048, mode === "s" ? null : t, wsel ? wsel.id : null) + '</svg>';
      if (mode === "s"){
        if (!SS) h += '<div style="font-size:15px;margin-top:8px">外側は「ボードに当てる（ささら無し）」の納めなので、ささらはありません。［納めを選ぶ］で変えられます。</div>';
        else if (!wsel) h += '<div style="font-size:15px;margin-top:8px">壁に当たる段がありません。</div>';
        else {
          var SC = sasaraCell(R, G, C, 118, wsel), rows = wsel.gr.slice().sort(function(p, q){ return (p.step * 2 + (p.kind === "r" ? 1 : 0)) - (q.step * 2 + (q.kind === "r" ? 1 : 0)); }).map(function(q){ var a2 = G.m > 0 ? q.s0 - wsel.a : wsel.b - q.s1, b2 = G.m > 0 ? q.s1 - wsel.a : wsel.b - q.s0, tr = q.kind === "t";
            return '<div style="border-bottom:1px solid #DCE3EB;padding:7px 2px"><div style="font-size:14px;font-weight:800;color:' + (tr ? "#C2571A" : "#9A5B00") + '">' + (tr ? "踏板の溝　" + q.step + "段目" : "蹴込み板の溝　" + (q.step <= 0 ? "床" : q.step + "段目") + "〜" + (q.step + 1 >= post.n ? "2階" : (q.step + 1) + "段目")) + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-variant-numeric:tabular-nums"><div><span style="font-size:11px;color:#555">横（左の端から）</span><div style="font-size:18px;font-weight:900;color:#111">' + fi(a2) + '〜' + fi(b2) + '</div></div><div><span style="font-size:11px;color:#555">高さ（下の端から）</span><div style="font-size:18px;font-weight:900;color:#111">' + fi(q.z0 - wsel.zb) + '〜' + fi(q.z1 - wsel.zb) + '</div></div></div></div>'; }).join("");
          h += '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF4E5;border:1px solid #E8742C;font-size:15px;line-height:1.5"><b>ささらの板 長さ ' + fi(wsel.len) + ' × 幅 ' + fi(wsel.wid) + '</b>（厚み ' + fm(C.st) + '・溝の深さ ' + fm(C.sd) + '）<br><span style="font-size:13px;color:#555">寸法は板の左の端（●＝0）と下の端から。板の下の端は床（1階の仕上げ）から ' + fi(wsel.zb) + '。' + (wsel.id === "L" || (wsel.id === "F" && G.sweep >= 180) ? "入隅まで通す板（壁の角まで）。" : "前の壁の板の面に突き付ける板。") + '溝は見える面の線。斜めの溝は奥へ向きが付きます。' + (wsel.share ? "<br><b>この壁の直線の溝は、もう1つの回りの図にも同じ物が出ます（同じ壁）。</b>" : "") + '</span></div>';
          h += '<svg viewBox="0 0 120 ' + (SC.h + 2).toFixed(1) + '" style="display:block;width:100%;max-width:620px;margin:6px auto 0;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif">' + SC.g + '</svg>';
          h += '<div style="font-size:12px;color:#555;margin-top:4px">濃い色＝踏板の溝、薄い色＝蹴込み板の溝。数字＝段。</div>';
          h += '<div style="margin-top:6px;border-top:1.5px solid #CBD3DC">' + rows + '</div>';
        }
      } else if (mode === "p"){
        h += '<div style="font-size:14px;margin-top:6px">高さ（合板から）<b>上 ' + fi(t.top + C.fin) + '・下 ' + fi(t.bot + C.fin) + '</b>　深さ <b>' + fm(C.d) + '</b></div>';
        h += '<div style="font-size:12px;color:#555;line-height:1.6">色の所を欠く。数字は柱の角（●＝0）から追った寸法。<span style="color:' + CO.cut + '">茶＝欠きの口の端</span>、<span style="color:' + CO.apex + '">青＝斜めの墨の奥の端（頂点 ×）</span>。</div>';
        h += '<svg viewBox="0 0 120 104" style="display:block;width:100%;max-width:620px;margin:0 auto;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif">' + planCell(R, G, t, C, 60, 52, 0.5) + '</svg>';
      } else {
        /* CAD-1204：切る寸法だけを大きく。上＝辺の長さと角度、下＝角●から追った寸法（見える所の青は出さず、字で1行だけ） */
        var Tg = treadGeo(G, t), hd = function(a, b){ return '<div style="margin-top:12px;border-top:1px solid #DCE3EB;padding-top:8px"><b style="font-size:16px;display:block">' + a + '</b><span style="font-size:12px;color:#555">' + b + '</span></div>'; };
        if (Tg) h += '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF4E5;border:1px solid #E8742C;font-size:15px;line-height:1.5"><b>取る板 ' + fm(Math.ceil(Tg.umax)) + ' × ' + fm(Math.ceil(Tg.vmax)) + '</b>（段鼻に沿って × 直角に）<br><span style="font-size:13px;color:#555">寸法は全部ピッタリの切る線。見える所（化粧）の段鼻は ' + fm(Tg.noseK) + '。' + esc(sotoTxt(C)) + '。</span></div>';
        h += hd("切る形（辺の長さ）", "辺の横の数字＝その辺の長さ。赤＝角度");
        var EC = edgeCell(R, G, t, C, 1, 1, 118, 110); if (typeof EC === "string") EC = { g: EC, h: 110 };
        h += '<svg viewBox="0 0 120 ' + (EC.h + 2).toFixed(1) + '" style="display:block;width:100%;max-width:620px;margin:0 auto;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif">' + EC.g + '</svg>';
        h += hd("角●からの追い寸法", "下＝段鼻に沿って、横＝段鼻から直角に");
        h += '<svg viewBox="0 0 120 150" style="display:block;width:100%;max-width:620px;margin:0 auto;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif">' + treadCell(R, G, t, C, 1, 1, 118, 148, { stack: true, noHead: true, cutOnly: true, fs: 9 }) + '</svg>';
      }
      body.innerHTML = h;
      var bx = body.querySelector("[data-x]"); if (bx) bx.onclick = function(){ ov.remove(); };
      var bp = body.querySelector("[data-pk]"); if (bp) bp.onclick = function(){ pick(function(){ draw(); }); };
      body.querySelectorAll("[data-i]").forEach(function(b){ b.onclick = function(){ cur = +b.dataset.i; draw(); }; });
      body.querySelectorAll("[data-m]").forEach(function(b){ b.onclick = function(){ if (b.disabled) return; mode = b.dataset.m; draw(); }; });
      body.querySelectorAll("[data-w]").forEach(function(b){ b.onclick = function(){ wcur = b.dataset.w; draw(); }; });
    };
    draw();
  }
  /* 図面集が開いた時：階段の図の行に［階段の納めを選ぶ］［1段ずつ大きく見る］ */
  function bar(box){
    if (!box) return; var Ls = list(); if (!Ls.length) return;
    var redoAll = function(){ try { var L2 = list(); box.querySelectorAll(".dzAct").forEach(function(a){ var nmEl = a.querySelector(".dzActName"); if (!nmEl) return; var q = null; L2.forEach(function(x){ if (nmEl.textContent.indexOf(x.no + " ") === 0) q = x; }); if (!q) return;
        var sh = a.previousElementSibling, cap = dzCapture411(function(){ drw415(q.kind); }); if (sh && cap) sh.innerHTML = dzSheet411(q.no, q.name, cap, q.notes); });
      if (typeof dzCrop477 === "function") dzCrop477(box, true); } catch(e){} };
    box.querySelectorAll(".dzAct").forEach(function(a){
      var nmEl = a.querySelector(".dzActName"); if (!nmEl || a.querySelector("[data-kd1199]")) return;
      var q = null; Ls.forEach(function(x){ if (nmEl.textContent.indexOf(x.no + " ") === 0) q = x; }); if (!q) return;
      a.style.flexWrap = "wrap";
      var pi = +q.kind.split(":")[1], ty = q.kind.split(":")[2];
      var b1 = document.createElement("button"); b1.type = "button"; b1.setAttribute("data-kd1199", "1"); b1.textContent = "階段の納めを選ぶ"; b1.style.fontWeight = "700";
      b1.onclick = function(){ pick(redoAll); };
      a.insertBefore(b1, nmEl.nextSibling);
      if (ty !== "e" && ty !== "pc" && ty !== "db"){ var b2 = document.createElement("button"); b2.type = "button"; b2.setAttribute("data-kd1199", "2"); b2.textContent = "1段ずつ大きく見る"; b2.style.fontWeight = "700";
        b2.onclick = function(){ view(pi, ty); }; a.insertBefore(b2, b1.nextSibling); }
    });
  }
  window.KAIDAN = { ver: 3, sasara: sasara, conf: conf, posts: posts, build: build, list: list, sheet: sheet, bar: bar, pick: pick, view: view, use: function(o){ ST = o || null; }, pc: pcModel };
})();
