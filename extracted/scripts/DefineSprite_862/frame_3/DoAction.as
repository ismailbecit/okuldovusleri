function people_action()
{
   var _loc1_ = undefined;
   _loc1_ = 0;
   while(_loc1_ < pmax)
   {
      switch(people[_loc1_].stat)
      {
         case PS_STAND:
            people[_loc1_].cnt--;
            if(people[_loc1_].cnt < 0)
            {
               start_sit(_loc1_);
            }
            break;
         case PS_SIT:
            sitting(_loc1_);
            break;
         case PS_WALK:
            walking(_loc1_);
            break;
         case PS_WAIT:
            people[_loc1_].cnt--;
            if(people[_loc1_].cnt < 0)
            {
               start_turn(_loc1_);
            }
            break;
         case PS_FIGHT:
            fighting(_loc1_);
            break;
         case PS_DEAD:
            dying(_loc1_);
      }
      _loc1_ = _loc1_ + 1;
   }
}
function people_pat(pn)
{
   var mc = eval("mcObject.mcPeople" + pn);
   mc.mcPat.gotoAndStop(1 + people[pn].col * 100 + people[pn].pat + people[pn].dir * 25);
}
function people_pos(pn)
{
   var cx = people[pn].cx;
   var cy = people[pn].cy;
   var mc = eval("mcObject.mcPeople" + pn);
   mc._x = cx * 12 - cy * 12;
   mc._y = cy * 6 + cx * 6;
   _parent.mcMap.move_people(pn,cx,cy);
}
function start_stand(pn)
{
   people[pn].stat = PS_STAND;
   people[pn].cnt = 20 + Math.random() * 30;
   people[pn].hc = 0;
   people[pn].pat = 10;
   people_pat(pn);
   people_pos(pn);
   people[pn].donothing = 0;
}
function start_sit(pn)
{
   var _loc5_ = new Array();
   var _loc4_ = 0;
   var _loc7_ = people[pn].cx;
   var _loc6_ = people[pn].cy;
   var _loc2_ = people[pn].col;
   var _loc1_ = 0;
   while(_loc1_ < pmax)
   {
      if(_loc1_ != pn)
      {
         if(people[_loc1_].stat > PS_DEAD)
         {
            if(people[_loc1_].col != _loc2_)
            {
               if(Math.abs(people[_loc1_].cx - _loc7_) + Math.abs(people[_loc1_].cy - _loc6_) <= 10)
               {
                  if(!(_loc2_ != user_col && top >= 0 && _loc2_ != top && people[_loc1_].col != top))
                  {
                     _loc5_[_loc4_] = _loc1_;
                     _loc4_ = _loc4_ + 1;
                  }
               }
            }
         }
      }
      _loc1_ = _loc1_ + 1;
   }
   if(_loc4_ > 0)
   {
      var _loc10_ = Math.floor(Math.random() * _loc4_);
      start_walk(pn,0,0,_loc5_[_loc10_]);
      return undefined;
   }
   people[pn].stat = PS_SIT;
   people[pn].cnt = 30 + Math.random() * 20;
   people[pn].pat = 13 + Math.floor(Math.random() * 3);
   people_pat(pn);
   var _loc9_ = Math.floor(people[pn].cx / 4);
   var _loc8_ = Math.floor(people[pn].cy / 4);
   people[pn].bx = _loc9_;
   people[pn].by = _loc8_;
   people[pn].area_num = bmap[_loc8_][_loc9_].n;
}
function sitting(pn)
{
   var n = people[pn].area_num;
   if(n >= 0)
   {
      if(area[n].areatype >= 2)
      {
         var col = people[pn].col;
         if(area[n].col != col)
         {
            area[n].val[col]++;
            if(area[n].val[col] >= 300)
            {
               area[n].col = col;
               var mc = eval("mcMapPatLayer.mcMapPat_" + area[n].by + "_" + area[n].bx);
               mc.gotoAndStop(1 + (area[n].areatype - 1) * 5 + col + 1);
               i = 0;
               while(i < 4)
               {
                  if(i != col)
                  {
                     area[n].val[i] = 0;
                  }
                  i++;
               }
               check_top();
            }
         }
      }
      if(area[n].areatype == 1 || area[n].areatype == 3)
      {
         var col = people[pn].col;
         if(area[n].col == col)
         {
            if(people[pn].hp < people[pn].mhp)
            {
               people[pn].hp += 0.1;
               if(people[pn].hp > people[pn].mhp)
               {
                  people[pn].hp = people[pn].mhp;
               }
               var mc = eval("mcObject.mcPeople" + pn);
               mc.mcHP.mcBar._width = people[pn].hp;
            }
         }
      }
   }
   people[pn].cnt--;
   if(people[pn].cnt < 0)
   {
      start_sit(pn);
   }
   people[pn].donothing = people[pn].donothing + 1;
}
function start_walk(pn, bx, by, t)
{
   people[pn].target_pn = t;
   if(t < 0)
   {
      people[pn].dest_sx = bx * 4 + Math.floor(Math.random() * 4);
      people[pn].dest_sy = by * 4 + Math.floor(Math.random() * 4);
   }
   else
   {
      var _loc4_ = people[t].cx;
      var _loc3_ = people[t].cy;
      if(Math.abs(_loc4_ - people[pn].cx) + Math.abs(_loc3_ - people[pn].cy) == 1)
      {
         start_fight(pn,t);
         if(people[t].stat == PS_FIGHT)
         {
            return undefined;
         }
         people[t].target_pn = pn;
         if(people[t].stat <= PS_WALK)
         {
            return undefined;
         }
         start_fight(t,pn);
         return undefined;
      }
      people[pn].dest_sx = _loc4_;
      people[pn].dest_sy = _loc3_;
   }
   people[pn].hc = 0;
   if(people[pn].stat != PS_WALK)
   {
      people[pn].pat = Math.floor(Math.random() * 10);
      start_turn(pn);
   }
}
function start_turn(pn)
{
   var cx = people[pn].cx;
   var cy = people[pn].cy;
   var hc = people[pn].hc;
   if(hc > 6)
   {
      var c = 0;
      var i = 0;
      while(i < 6)
      {
         hc--;
         if(cx == people[pn].hx[hc] && cy == people[pn].hy[hc])
         {
            c++;
         }
         i++;
      }
      if(c >= 3)
      {
         start_stand(pn);
         return undefined;
      }
   }
   if(people[pn].target_pn >= 0)
   {
      var t = people[pn].target_pn;
      people[pn].dest_sx = people[t].cx;
      people[pn].dest_sy = people[t].cy;
   }
   if(!set_dir(pn))
   {
      if(people[pn].stat == PS_WAIT)
      {
         start_stand(pn);
      }
      else
      {
         start_wait(pn);
      }
      return undefined;
   }
   people[pn].stat = PS_WALK;
   people[pn].cnt = 0;
   smap[cy][cx].pn = -1;
   people[pn].hc = people[pn].hc + 1;
   hc = people[pn].hc;
   people[pn].hx[hc] = cx;
   people[pn].hy[hc] = cy;
   var dir = people[pn].dir;
   cx += addx[dir];
   cy += addy[dir];
   smap[cy][cx].pn = pn;
   people[pn].cx = cx;
   people[pn].cy = cy;
   var mc = eval("mcObject.mcPeople" + pn);
   mc.swapDepths(smap[cy][cx].prio);
   _parent.mcMap.move_people(pn,cx,cy);
}
function walking(pn)
{
   var dir = people[pn].dir;
   var mc = eval("mcObject.mcPeople" + pn);
   mc._x += 2 * movex[dir];
   mc._y += movey[dir];
   people_pat(pn);
   people[pn].pat = people[pn].pat + 1;
   if(people[pn].pat >= 10)
   {
      people[pn].pat = 0;
   }
   people[pn].cnt = people[pn].cnt + 1;
   if(people[pn].cnt < 6)
   {
      return undefined;
   }
   var cx = people[pn].cx;
   var cy = people[pn].cy;
   if(people[pn].target_pn >= 0)
   {
      var t = people[pn].target_pn;
      if(people[t].stat <= PS_DEAD)
      {
         start_stand(pn);
         return undefined;
      }
      var dx = people[t].cx;
      var dy = people[t].cy;
      if(Math.abs(dx - cx) + Math.abs(dy - cy) == 1)
      {
         start_fight(pn,t);
         if(people[t].stat == PS_FIGHT)
         {
            return undefined;
         }
         people[t].target_pn = pn;
         if(people[t].stat <= PS_WALK)
         {
            return undefined;
         }
         start_fight(t,pn);
         return undefined;
      }
   }
   else
   {
      var dx = people[pn].dest_sx;
      var dy = people[pn].dest_sy;
      if(cx == dx && cy == dy)
      {
         start_stand(pn);
         return undefined;
      }
   }
   start_turn(pn);
}
function set_dir(pn)
{
   var _loc14_ = people[pn].dest_sx;
   var _loc13_ = people[pn].dest_sy;
   var _loc9_ = people[pn].cx;
   var _loc8_ = people[pn].cy;
   if(_loc9_ == _loc14_ && _loc8_ == _loc13_)
   {
      return 0;
   }
   var _loc10_ = new Array();
   var _loc6_ = 0;
   var _loc1_ = undefined;
   var _loc5_ = _loc14_ - _loc9_;
   var _loc4_ = _loc13_ - _loc8_;
   var _loc7_ = -1;
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      var _loc3_ = addx[_loc1_];
      var _loc2_ = addy[_loc1_];
      if(!(_loc5_ > 0 && _loc3_ < 0))
      {
         if(!(_loc5_ < 0 && _loc3_ > 0))
         {
            if(!(_loc4_ > 0 && _loc2_ < 0))
            {
               if(!(_loc4_ < 0 && _loc2_ > 0))
               {
                  var _loc16_ = _loc9_ + _loc3_;
                  var _loc15_ = _loc8_ + _loc2_;
                  if(!(_loc16_ < 0 || _loc16_ >= ssize || _loc15_ < 0 || _loc15_ >= ssize))
                  {
                     if(smap[_loc15_][_loc16_].pn < 0)
                     {
                        if(_loc5_ == 0 && _loc2_)
                        {
                           _loc7_ = _loc1_;
                        }
                        if(_loc4_ == 0 && _loc3_)
                        {
                           _loc7_ = _loc1_;
                        }
                        _loc10_[_loc6_] = _loc1_;
                        _loc6_ = _loc6_ + 1;
                     }
                  }
               }
            }
         }
      }
      _loc1_ = _loc1_ + 1;
   }
   if(_loc6_ == 0)
   {
      return 0;
   }
   var _loc17_ = Math.floor(Math.random() * _loc6_);
   var _loc11_ = _loc10_[_loc17_];
   if(_loc7_ >= 0)
   {
      _loc11_ = _loc7_;
   }
   _loc16_ = _loc9_ + addx[_loc11_];
   _loc15_ = _loc8_ + addy[_loc11_];
   if(_loc16_ < 0 || _loc16_ >= ssize || _loc15_ < 0 || _loc15_ >= ssize)
   {
      return 0;
   }
   people[pn].dir = _loc11_;
   return 1;
}
function start_wait(pn)
{
   people[pn].stat = PS_WAIT;
   people[pn].cnt = 20 + Math.random() * 80;
   people[pn].hc = 0;
   people[pn].pat = 10;
   people_pat(pn);
}
function start_fight(pn, t)
{
   if(people[pn].stat == PS_FIGHT)
   {
      return undefined;
   }
   people[pn].stat = PS_FIGHT;
   people[pn].fs = 0;
   people[pn].pat = 16;
   people[pn].target_pn = t;
   fight_dir(pn);
   people_pat(pn);
}
function fighting(pn)
{
   var t = people[pn].target_pn;
   switch(people[pn].fs)
   {
      case 0:
         if(people[t].stat != PS_WALK)
         {
            people[pn].pat = 17;
            people[pn].cnt = 1;
            people_pat(pn);
            people[pn].fs = 1;
         }
         break;
      case 1:
         people[pn].cnt--;
         if(people[pn].cnt < 0)
         {
            people[pn].pat = 18;
            people[pn].cnt = 1;
            people_pat(pn);
            people[pn].fs = 2;
         }
         break;
      case 2:
         people[pn].cnt--;
         if(people[pn].cnt < 0)
         {
            people[pn].pat = 19;
            people_pat(pn);
            people[pn].fs = 3;
            people[pn].cnt = 10;
            if(!target_exist(pn,t))
            {
               return undefined;
            }
            if(Math.random() * 10 < 5)
            {
               return undefined;
            }
            people[t].pat = 20;
            people[t].fs = 3;
            people[t].cnt = 5;
            people_pat(t);
            people[t].hp -= people[pn].punch;
            var mc = eval("mcObject.mcPeople" + t);
            if(people[t].hp <= 0)
            {
               mc.mcHP.mcBar._visible = false;
               start_dead(t);
               start_levelup(pn);
               if(is_inside(mc._x,mc._y))
               {
                  _root.sndDead.start();
               }
               return undefined;
            }
            if(is_inside(mc._x,mc._y))
            {
               _root.sndPunch.start();
            }
            mc.mcHP.mcBar._width = people[t].hp;
            people[t].target_pn = pn;
            fight_dir(t);
            if(people[t].stat == PS_FIGHT)
            {
               return undefined;
            }
            start_fight(t,pn);
         }
         break;
      case 3:
         people[pn].cnt--;
         if(people[pn].cnt < 0)
         {
            if(!target_exist(pn,t))
            {
               start_stand(pn);
               return undefined;
            }
            people[pn].pat = 17;
            people_pat(pn);
            people[pn].fs = 1;
            people[pn].cnt = 1;
         }
   }
}
function fight_dir(pn)
{
   var _loc3_ = people[pn].target_pn;
   var _loc5_ = people[_loc3_].cx - people[pn].cx;
   var _loc4_ = people[_loc3_].cy - people[pn].cy;
   var _loc1_ = 0;
   if(_loc4_ > 0)
   {
      _loc1_ = 1;
   }
   if(_loc5_ < 0)
   {
      _loc1_ = 2;
   }
   if(_loc4_ < 0)
   {
      _loc1_ = 3;
   }
   people[pn].dir = _loc1_;
}
function target_exist(pn, t)
{
   if(people[t].stat <= PS_WALK)
   {
      return 0;
   }
   var _loc1_ = people[pn].dir;
   var _loc5_ = people[pn].cx + addx[_loc1_];
   if(people[t].cx != _loc5_)
   {
      return 0;
   }
   var _loc4_ = people[pn].cy + addy[_loc1_];
   if(people[t].cy != _loc4_)
   {
      return 0;
   }
   return 1;
}
function is_inside(px, py)
{
   var _loc2_ = px + _X;
   var _loc1_ = py + _Y;
   if(_loc2_ < 0 || _loc2_ >= 640)
   {
      return 0;
   }
   if(_loc1_ < 0 || _loc1_ >= 400)
   {
      return 0;
   }
   return 1;
}
function start_levelup(pn)
{
   var mc = eval("mcObject.mcPeople" + pn);
   mc.mcLevelup.gotoAndPlay(2);
   people[pn].mhp += 1;
   mc.mcHP._x = - Math.floor(people[pn].mhp / 2);
   mc.mcHP.mcBar._width = people[pn].hp;
   mc.mcHP.mcBG._width = people[pn].mhp;
}
function start_dead(pn)
{
   people[pn].stat = PS_DEAD;
   people[pn].cnt = 10;
   people[pn].fs = 0;
   people[pn].pat = 20;
   people_pat(pn);
}
function dying(pn)
{
   switch(people[pn].fs)
   {
      case 0:
         if(people[pn].cnt <= 0)
         {
            people[pn].cnt = 3;
            people[pn].pat = people[pn].pat + 1;
            people_pat(pn);
            if(people[pn].pat >= 23)
            {
               people[pn].cnt = 12;
               people[pn].fs = 1;
            }
         }
         break;
      case 1:
         people[pn].pat = !(people[pn].cnt % 2) ? 24 : 23;
         people_pat(pn);
         if(people[pn].cnt <= 0)
         {
            people[pn].stat = 0;
            var mc = eval("mcObject.mcPeople" + pn);
            mc._visible = false;
            var cx = people[pn].cx;
            var cy = people[pn].cy;
            smap[cy][cx].pn = -1;
            _parent.mcMap.delete_people(pn);
            var col = people[pn].col;
            player[col].people_cnt--;
            if(player[col].people_cnt <= 0)
            {
               player[col].exist = 0;
               on_annihilated(col);
            }
            check_top();
         }
   }
   people[pn].cnt--;
}
function on_annihilated(col)
{
   var _loc3_ = 0;
   var _loc2_ = 0;
   while(_loc2_ < 4)
   {
      if(player[_loc2_].exist)
      {
         _loc3_ = _loc3_ + 1;
      }
      _loc2_ = _loc2_ + 1;
   }
   var _loc5_ = 5000;
   var _loc6_ = ["Black","Green","Yellow","Purple"];
   var _loc4_ = _loc6_[col] + " is annihilated.";
   if(col == user_col)
   {
      _loc4_ = "You lose...";
      _loc5_ = -1;
   }
   if(_loc3_ == 1)
   {
      _loc5_ = -1;
      if(player[user_col].exist)
      {
         _loc4_ = "You win !!";
      }
   }
   _parent.mcMes.start_mes(_loc4_,_loc5_);
}
function check_top()
{
   var _loc1_ = undefined;
   var _loc4_ = -1;
   v = [0,0,0,0];
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      v[_loc1_] = player[_loc1_].people_cnt;
      _loc1_ = _loc1_ + 1;
   }
   _loc1_ = 0;
   while(_loc1_ < areamax)
   {
      if(area[_loc1_].areatype == 2)
      {
         var _loc2_ = area[_loc1_].col;
         if(player[_loc2_].exist)
         {
            v[_loc2_] = v[_loc2_] + 1;
         }
      }
      _loc1_ = _loc1_ + 1;
   }
   v[1] /= 2;
   var _loc3_ = 0;
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      _loc3_ += v[_loc1_];
      _loc1_ = _loc1_ + 1;
   }
   _loc1_ = 0;
   while(_loc1_ < 4)
   {
      if(v[_loc1_] > _loc3_ * 0.4)
      {
         _loc4_ = _loc1_;
      }
      _loc1_ = _loc1_ + 1;
   }
   top = _loc4_;
}
