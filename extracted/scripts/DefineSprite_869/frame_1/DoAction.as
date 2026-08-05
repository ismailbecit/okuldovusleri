function move_frame()
{
   mcFrame._x = _xmouse;
   mcFrame._y = _ymouse - 17;
   _parent.mcStage._x = (- mcFrame._x) * 12 + 320;
   _parent.mcStage._y = (- mcFrame._y) * 12;
}
function start_people(pmax)
{
   var i = 0;
   while(i < pmax)
   {
      var mcName = "mcPeople" + i;
      mcLayer.attachMovie("mcDotOrg",mcName,i);
      var mc = eval("mcLayer." + mcName);
      mc._visible = false;
      i++;
   }
}
function appear_people(pn, cx, cy, col)
{
   var mc = eval("mcLayer.mcPeople" + pn);
   mc._visible = true;
   mc._x = Math.floor(cx - cy);
   mc._y = Math.floor(cy / 2 + cx / 2);
   mc.gotoAndStop(1 + col);
}
function move_people(pn, cx, cy)
{
   var mc = eval("mcLayer.mcPeople" + pn);
   mc._x = Math.floor(cx - cy);
   mc._y = Math.floor(cy / 2 + cx / 2);
}
function delete_people(pn)
{
   var mc = eval("mcLayer.mcPeople" + pn);
   mc._visible = false;
}
onRollOver = onDragOver = function()
{
   _parent.mcStage.clickable = 0;
};
onRollOut = onDragOut = function()
{
   _parent.mcStage.clickable = 1;
   stat = 0;
};
stat = 0;
onPress = function()
{
   if(_parent.mcStage.mapdrag)
   {
      return undefined;
   }
   stat = 1;
   move_frame();
};
onMouseMove = function()
{
   if(_parent.mcStage.mapdrag)
   {
      return undefined;
   }
   if(stat == 1)
   {
      move_frame();
   }
};
onMouseUp = function()
{
   stat = 0;
};
