function start_quit()
{
   btQuit._visible = false;
   mcFade.fadeout();
}
function after_fadeout()
{
   _parent.gotoAndStop("title");
}
btCancel.onRollOver = function()
{
   mcStage.clickable = 0;
};
btCancel.onRollOut = btCancel.onDragOut = function()
{
   mcStage.clickable = 1;
};
btCancel.onRelease = function()
{
   _root.sndCancel.start();
   mcStage.cancel_pickup();
   btCancel._visible = false;
};
btCancel._visible = false;
btQuit.onRollOver = function()
{
   mcStage.clickable = 0;
};
btQuit.onRollOut = btCancel.onDragOut = function()
{
   mcStage.clickable = 1;
};
btQuit.onRelease = function()
{
   start_quit();
};
tfDebug.text = "";
