function minimap()
{
   _parent.mcMap.mcFrame._x = (- (_X - 320)) / 12;
   _parent.mcMap.mcFrame._y = (- _Y) / 12;
}
user_col = _parent._parent.user_col;
if(user_col == undefined)
{
   user_col = 0;
}
bsize = 16;
mcGround._xscale = bsize * 100;
mcGround._yscale = bsize * 100;
addx = [1,0,-1,0];
addy = [0,1,0,-1];
movex = [1,-1,-1,1];
movey = [1,1,-1,-1];
mappat = new Array();
c = 0;
i = 0;
while(i < 3)
{
   j = 0;
   while(j < 5)
   {
      mappat[c] = new Object();
      mappat[c].areatype = 1 + i;
      mappat[c].col = j - 1;
      c++;
      j++;
   }
   i++;
}
mappat[0].areatype = 0;
bmap = new Array();
i = 0;
while(i < bsize)
{
   bmap[i] = new Array();
   j = 0;
   while(j < bsize)
   {
      bmap[i][j] = new Object();
      bmap[i][j].pat = 0;
      bmap[i][j].n = -1;
      j++;
   }
   i++;
}
jun = [1,2,3,4];
i = 0;
while(i < 4)
{
   r = Math.floor(Math.random() * 4);
   tmp = jun[r];
   jun[r] = jun[i];
   jun[i] = tmp;
   i++;
}
c = 0;
i = 0;
while(i < 2)
{
   j = 0;
   while(j < 2)
   {
      s = bsize - 1;
      bmap[i * s][j * s].pat = jun[c];
      c++;
      j++;
   }
   i++;
}
max = 0.1 * bsize * bsize;
i = 0;
while(i < max)
{
   rx = Math.floor(Math.random() * bsize);
   ry = Math.floor(Math.random() * bsize);
   f = 0;
   if(bmap[ry][rx].pat)
   {
      f = 1;
   }
   j = 0;
   while(j < 4)
   {
      var nx = rx + addx[j];
      if(nx >= 0 && nx < bsize)
      {
         var ny = ry + addy[j];
         if(ny >= 0 && ny < bsize)
         {
            if(bmap[ny][nx].pat)
            {
               f = 1;
            }
         }
      }
      j++;
   }
   if(f == 0)
   {
      bmap[ry][rx].pat = Math.random() * 3 >= 2 ? 10 : 5;
   }
   i++;
}
area = new Array();
c = 0;
i = 0;
while(i < bsize)
{
   j = 0;
   while(j < bsize)
   {
      p = bmap[i][j].pat;
      if(p != 0)
      {
         var mcName = "mcMapPat_" + i + "_" + j;
         mcMapPatLayer.attachMovie("mcMapPatOrg",mcName,c);
         var mc = eval("mcMapPatLayer." + mcName);
         mc._x = j * 48 - i * 48;
         mc._y = i * 24 + j * 24;
         mc.gotoAndStop(1 + p);
         area[c] = new Object();
         area[c].bx = j;
         area[c].by = i;
         area[c].areatype = mappat[p].areatype;
         area[c].col = mappat[p].col;
         area[c].val = [0,0,0,0];
         bmap[i][j].n = c;
         c++;
      }
      j++;
   }
   i++;
}
areamax = c;
ssize = bsize * 4;
smap = new Array();
i = 0;
while(i < ssize)
{
   smap[i] = new Array();
   j = 0;
   while(j < ssize)
   {
      smap[i][j] = new Object();
      smap[i][j].pn = -1;
      smap[i][j].prio = (i + j) * ssize + j;
      j++;
   }
   i++;
}
player = new Array();
i = 0;
while(i < 4)
{
   player[i] = new Object();
   player[i].exist = 0;
   i++;
}
i = 0;
while(i < bsize)
{
   j = 0;
   while(j < bsize)
   {
      p = bmap[i][j].pat;
      if(mappat[p].areatype == 1)
      {
         col = mappat[p].col;
         player[col].exist = 1;
         player[col].basex = j;
         player[col].basey = i;
         player[col].people_cnt = 0;
         player[col].appear_cnt = 0;
      }
      j++;
   }
   i++;
}
top = -1;
sw = 640;
sh = 400;
bx = player[user_col].basex;
by = player[user_col].basey;
xx = bx * 48 - by * 48;
yy = by * 24 + bx * 24;
_X = sw / 2 - xx;
if(_X > sw / 2 + (bsize - 4) * 48)
{
   _X = sw / 2 + (bsize - 4) * 48;
}
if(_X < sw / 2 - (bsize - 4) * 48)
{
   _X = sw / 2 - (bsize - 4) * 48;
}
_Y = sh / 2 - yy;
if(_Y > 80)
{
   _Y = 80;
}
if(_Y < - (sh + 80))
{
   _Y = - (sh + 80);
}
spec_appear = [1500,500,1500,1500];
spec_hp = [20,10,25,15];
spec_punch = [4,2,3,5];
