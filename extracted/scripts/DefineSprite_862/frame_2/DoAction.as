function appear_people(pn, cx, cy, col)
{
   smap[cy][cx].pn = pn;
   people[pn].stat = PS_STAND;
   people[pn].cx = cx;
   people[pn].cy = cy;
   people[pn].cnt = 10 + Math.random() * 20;
   people[pn].dir = Math.floor(Math.random() * 4);
   people[pn].pickup = 0;
   people[pn].hp = people[pn].mhp = spec_hp[col];
   people[pn].punch = spec_punch[col];
   people[pn].lev = 0;
   people[pn].col = col;
   var mc = eval("mcObject.mcPeople" + pn);
   mc._x = cx * 12 - cy * 12;
   mc._y = cy * 6 + cx * 6;
   mc.mcPat.gotoAndStop(col * 100 + 11 + people[pn].dir * 25);
   mc.swapDepths(smap[cy][cx].prio);
   mc._visible = true;
   mc.mcHP._x = - Math.floor(people[pn].mhp / 2);
   mc.mcHP.mcBar._visible = true;
   mc.mcHP.mcBar._width = people[pn].hp;
   mc.mcHP.mcBG._width = people[pn].mhp;
   mc.mcPickup._visible = false;
   player[col].people_cnt = player[col].people_cnt + 1;
   _parent.mcMap.appear_people(pn,cx,cy,col);
}
function add_people(col)
{
   if(player[col].exist == 0)
   {
      return undefined;
   }
   if(player[col].people_cnt >= pmax / 4)
   {
      return undefined;
   }
   var _loc1_ = undefined;
   var _loc3_ = undefined;
   var _loc9_ = -1;
   _loc1_ = 0;
   while(_loc1_ < pmax)
   {
      if(people[_loc1_].stat == 0)
      {
         _loc9_ = _loc1_;
         break;
      }
      _loc1_ = _loc1_ + 1;
   }
   if(_loc9_ < 0)
   {
      return undefined;
   }
   var _loc8_ = player[col].basex;
   var _loc7_ = player[col].basey;
   var _loc6_ = new Array();
   var _loc2_ = 0;
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      _loc3_ = 0;
      while(_loc3_ < 4)
      {
         var _loc5_ = _loc8_ * 4 + _loc3_;
         var _loc4_ = _loc7_ * 4 + _loc1_;
         if(smap[_loc4_][_loc5_].pn < 0)
         {
            _loc6_[_loc2_] = new Object();
            _loc6_[_loc2_].cx = _loc5_;
            _loc6_[_loc2_].cy = _loc4_;
            _loc2_ = _loc2_ + 1;
         }
         _loc3_ = _loc3_ + 1;
      }
      _loc1_ = _loc1_ + 1;
   }
   if(_loc2_ == 0)
   {
      return undefined;
   }
   var _loc11_ = Math.floor(Math.random() * _loc2_);
   appear_people(_loc9_,_loc6_[_loc11_].cx,_loc6_[_loc11_].cy,col);
}
function check_add_people()
{
   var _loc1_ = undefined;
   _loc1_ = 0;
   while(_loc1_ < areamax)
   {
      if(area[_loc1_].areatype == 2)
      {
         var _loc2_ = area[_loc1_].col;
         if(_loc2_ >= 0)
         {
            player[_loc2_].appear_cnt = player[_loc2_].appear_cnt + 1;
         }
      }
      _loc1_ = _loc1_ + 1;
   }
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      if(player[_loc1_].exist != 0)
      {
         player[_loc1_].appear_cnt += 2;
         if(player[_loc1_].appear_cnt > spec_appear[_loc1_])
         {
            player[_loc1_].appear_cnt -= spec_appear[_loc1_];
            add_people(_loc1_);
         }
      }
      _loc1_ = _loc1_ + 1;
   }
}
PS_ = 0;
PS_DEAD = 1;
PS_WALK = 2;
PS_STAND = 3;
PS_SIT = 4;
PS_WAIT = 5;
PS_FIGHT = 6;
pmax = 48;
people = new Array();
i = 0;
while(i < pmax)
{
   people[i] = new Object();
   people[i].stat = 0;
   people[i].hx = new Array();
   people[i].hy = new Array();
   people[i].hc = 0;
   var mcName = "mcPeople" + i;
   mcObject.attachMovie("mcBlackManOrg",mcName,ssize * ssize + i);
   var mc = eval("mcObject." + mcName);
   mc._visible = false;
   i++;
}
_parent.mcMap.start_people(pmax);
i = 0;
while(i < 4)
{
   if(player[i].exist != 0)
   {
      j = 0;
      while(j < 3)
      {
         add_people(i);
         j++;
      }
   }
   i++;
}
