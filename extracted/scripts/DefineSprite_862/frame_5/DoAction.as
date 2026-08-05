function appear_cursor()
{
   var _loc4_ = _xmouse;
   var _loc3_ = _ymouse;
   var _loc6_ = _loc3_ + _loc4_ / 2;
   var _loc5_ = _loc3_ - _loc4_ / 2;
   var _loc2_ = Math.floor(_loc6_ / 48);
   var _loc1_ = Math.floor(_loc5_ / 48);
   mcCursor.bx = _loc2_;
   mcCursor.by = _loc1_;
   mcCursor._x = _loc2_ * 48 - _loc1_ * 48;
   mcCursor._y = _loc1_ * 24 + _loc2_ * 24;
   mcCursor._visible = true;
   mcArrow._visible = false;
}
function get_pointed_pn(msx, msy, flg)
{
   var pn = -1;
   var max = -999;
   var i = 0;
   for(; i < pmax; i++)
   {
      if(people[i].stat > PS_DEAD)
      {
         if(flg == 0)
         {
            if(people[i].col == user_col)
            {
               continue;
            }
         }
         var mc = eval("mcObject.mcPeople" + i);
         var px = mc._x;
         var py = mc._y;
         if(py >= max)
         {
            if(msx >= px - 12 && msx < px + 12 && msy >= py - 32 && msy < py + 12)
            {
               pn = i;
               max = py;
            }
         }
      }
   }
   return pn;
}
function appear_arrow(pn)
{
   var mc = eval("mcObject.mcPeople" + pn);
   mcArrow._x = mc._x;
   mcArrow._y = mc._y - 32;
   mcArrow._visible = true;
   mcCursor._visible = false;
}
function cancel_pickup()
{
   var i = 0;
   while(i < pmax)
   {
      people[i].pickup = 0;
      var mc = eval("mcObject.mcPeople" + i);
      mc.mcPickup._visible = false;
      i++;
   }
   operation_status = 0;
   mcCursor._visible = false;
   mcArrow._visible = false;
}
stop();
onEnterFrame = function()
{
   people_action();
   com_orders();
   check_add_people();
};
clickable = 1;
mapdrag = 0;
operation_status = 0;
mcCursor._visible = false;
minimap();
onMouseDown = function()
{
   if(clickable == 0)
   {
      return undefined;
   }
   if(Key.isDown(32))
   {
      this.startDrag();
      mapdrag = 1;
      return undefined;
   }
   mapdrag = 0;
   if(operation_status == 0)
   {
      operation_status = 1;
      mcRect.init_pos(_xmouse,_ymouse);
   }
   if(operation_status == 2)
   {
      var target_pn = get_pointed_pn(_xmouse,_ymouse,0);
      var i = 0;
      while(i < pmax)
      {
         if(people[i].stat > PS_DEAD)
         {
            if(people[i].pickup)
            {
               people[i].pickup = 0;
               if(people[i].col == user_col)
               {
                  start_walk(i,mcCursor.bx,mcCursor.by,target_pn);
               }
               var mc = eval("mcObject.mcPeople" + i);
               mc.mcPickup._visible = false;
            }
         }
         i++;
      }
      operation_status = 0;
      if(target_pn >= 0)
      {
         mcArrow.clicked();
         mcCursor._visible = false;
      }
      else
      {
         mcCursor.clicked();
         mcArrow._visible = false;
      }
      _parent.btCancel._visible = false;
      _root.sndMove.start();
   }
};
onMouseMove = function()
{
   if(clickable == 0)
   {
      return undefined;
   }
   if(mapdrag)
   {
      return undefined;
   }
   if(operation_status == 1)
   {
      mcRect.end_x = _xmouse;
      mcRect.end_y = _ymouse;
      mcRect.appear_rect();
   }
   if(operation_status == 2)
   {
      var _loc1_ = get_pointed_pn(_xmouse,_ymouse,0);
      if(_loc1_ < 0)
      {
         appear_cursor();
      }
      else
      {
         appear_arrow(_loc1_);
      }
   }
};
onMouseUp = function()
{
   var i;
   if(mapdrag)
   {
      this.stopDrag();
      mapdrag = 0;
      minimap();
      return undefined;
   }
   if(clickable == 0)
   {
      return undefined;
   }
   if(operation_status == 1)
   {
      mcRect._visible = false;
      operation_status = 0;
      var f = 0;
      var i = 0;
      while(i < pmax)
      {
         people[i].pickup = 0;
         i++;
      }
      if(mcRect.end_x == mcRect.start_x && mcRect.end_y == mcRect.start_y)
      {
         var pn = get_pointed_pn(mcRect.end_x,mcRect.end_y,1);
         if(pn >= 0)
         {
            if(people[pn].col == user_col)
            {
               people[pn].pickup = 1;
               i = 0;
               while(i < pmax)
               {
                  var mc = eval("mcObject.mcPeople" + i);
                  mc.mcPickup._visible = i != pn ? false : true;
                  i++;
               }
               f = 1;
            }
         }
      }
      else
      {
         var x1 = mcRect.x1 - 12;
         var x2 = mcRect.x2 + 12;
         var y1 = mcRect.y1 - 12;
         var y2 = mcRect.y2 + 32;
         i = 0;
         while(i < pmax)
         {
            if(people[i].stat > PS_DEAD)
            {
               if(people[i].col == user_col)
               {
                  var mc = eval("mcObject.mcPeople" + i);
                  var px = mc._x;
                  var py = mc._y;
                  if(px >= x1 && px <= x2 && py >= y1 && py <= y2)
                  {
                     people[i].pickup = 1;
                     mc.mcPickup._visible = true;
                     f = 1;
                  }
                  else
                  {
                     mc.mcPickup._visible = false;
                  }
               }
            }
            i++;
         }
      }
      if(f)
      {
         _root.sndSelect.start();
         operation_status = 2;
         appear_cursor();
         _parent.btCancel._visible = true;
      }
   }
};
